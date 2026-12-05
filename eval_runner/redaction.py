"""Exact selected-provider value redaction, shared by judging and report export."""
from __future__ import annotations

import json
import os
from pathlib import Path
import shlex
import stat
from typing import Any, Iterable

_MAX_SOURCE_BYTES = 1_048_576
_MAX_NODES = 10_000
_MAX_DEPTH = 100


def _read_source(path: Path) -> str | None:
    # Anchor POSIX reads to the selected directory, so replacing its pathname
    # cannot redirect the later file open into another profile.
    if os.open in os.supports_dir_fd and os.stat in os.supports_dir_fd:
        parent = path.parent.lstat()
        directory_fd = os.open(path.parent, os.O_RDONLY | getattr(os, 'O_DIRECTORY', 0)
                               | getattr(os, 'O_NOFOLLOW', 0) | getattr(os, 'O_NONBLOCK', 0))
        try:
            selected = os.fstat(directory_fd)
            if not stat.S_ISDIR(selected.st_mode) or (parent.st_dev, parent.st_ino) != (selected.st_dev, selected.st_ino):
                raise ValueError('Credential redaction directory changed before reading')
            return _read_source_file(path, directory_fd)
        finally:
            os.close(directory_fd)
    return _read_source_file(path)


def _read_source_file(path: Path, directory_fd: int | None = None) -> str | None:
    try:
        observed = (path.lstat() if directory_fd is None else
                    os.stat(path.name, dir_fd=directory_fd, follow_symlinks=False))
    except FileNotFoundError:
        return None
    if stat.S_ISLNK(observed.st_mode) or not stat.S_ISREG(observed.st_mode):
        raise ValueError('Credential redaction requires regular, non-symlink source files')
    if getattr(observed, 'st_file_attributes', 0) & getattr(stat, 'FILE_ATTRIBUTE_REPARSE_POINT', 0):
        raise ValueError('Credential redaction refuses reparse-point sources')
    if observed.st_size > _MAX_SOURCE_BYTES:
        raise ValueError('Credential redaction source exceeds its bound')
    descriptor = os.open(path if directory_fd is None else path.name,
                         os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0) | getattr(os, 'O_NONBLOCK', 0),
                         **({} if directory_fd is None else {'dir_fd': directory_fd}))
    try:
        initial = os.fstat(descriptor)
        identity = (initial.st_dev, initial.st_ino, initial.st_mode, initial.st_size,
                    initial.st_mtime_ns, initial.st_ctime_ns)
        if not stat.S_ISREG(initial.st_mode) or identity != (
            observed.st_dev, observed.st_ino, observed.st_mode, observed.st_size,
            observed.st_mtime_ns, observed.st_ctime_ns,
        ):
            raise ValueError('Credential redaction source changed before reading')
        content = bytearray()
        while len(content) <= _MAX_SOURCE_BYTES:
            block = os.read(descriptor, min(65536, _MAX_SOURCE_BYTES + 1 - len(content)))
            if not block:
                break
            content.extend(block)
        final = os.fstat(descriptor)
        if len(content) > _MAX_SOURCE_BYTES or len(content) != initial.st_size or identity != (
            final.st_dev, final.st_ino, final.st_mode, final.st_size,
            final.st_mtime_ns, final.st_ctime_ns,
        ):
            raise ValueError('Credential redaction source changed while reading or exceeded its bound')
        return bytes(content).decode('utf-8')
    finally:
        os.close(descriptor)


def collect_selected_credential_values(directory: Path) -> frozenset[str]:
    """Collect only auth.json/.env from an already selected private runtime directory."""
    directory = Path(directory)
    try:
        info = directory.lstat()
    except FileNotFoundError:
        return frozenset()
    if stat.S_ISLNK(info.st_mode) or not stat.S_ISDIR(info.st_mode):
        raise ValueError('Credential redaction requires a real source directory')
    if getattr(info, 'st_file_attributes', 0) & getattr(stat, 'FILE_ATTRIBUTE_REPARSE_POINT', 0):
        raise ValueError('Credential redaction refuses reparse-point directories')
    values: set[str] = set()
    remaining = [_MAX_NODES]

    def collect(value: Any, depth: int = 0) -> None:
        remaining[0] -= 1
        if depth > _MAX_DEPTH or remaining[0] < 0:
            raise ValueError('Credential redaction structure exceeds its bound')
        if isinstance(value, dict):
            for child in value.values():
                collect(child, depth + 1)
        elif isinstance(value, list):
            for child in value:
                collect(child, depth + 1)
        elif isinstance(value, str) and len(value) >= 8:
            values.add(value)

    auth = _read_source(directory / 'auth.json')
    if auth is not None:
        try:
            collect(json.loads(auth))
        except (RecursionError, UnicodeError) as error:
            raise ValueError('Credential redaction source is not bounded valid JSON') from error
    dotenv = _read_source(directory / '.env')
    if dotenv is not None:
        for line in dotenv.splitlines():
            remaining[0] -= 1
            if remaining[0] < 0:
                raise ValueError('Credential redaction structure exceeds its bound')
            _name, separator, value = line.partition('=')
            if separator and value:
                values.add(value)
                parsed = shlex.split(value, comments=True)
                if len(parsed) == 1 and parsed[0]:
                    values.add(parsed[0])
                try:
                    decoded = json.loads(value)
                except (ValueError, RecursionError):
                    decoded = None
                if isinstance(decoded, str) and decoded:
                    values.add(decoded)
    return frozenset(values)


def redact_selected_values(data: Any, values: Iterable[str]) -> Any:
    """Scrub original and refreshed opaque values from strings and JSON-shaped data."""
    if isinstance(values, (str, bytes)):
        raise ValueError('Credential redaction values must be a collection of strings')
    pool = frozenset(values)
    if any(not isinstance(value, str) or not value for value in pool):
        raise ValueError('Credential redaction values must be nonempty strings')
    # Verifier stdout can contain JSON which is serialized again into evidence.
    # Native stream tool events add one more layer around the terminal result.
    # Cover these three known transport layers and literal provider values.
    representations = set(pool)
    frontier = set(pool)
    for _ in range(3):
        encoded = {json.dumps(value, ensure_ascii=ascii_only)[1:-1]
                   for value in frontier for ascii_only in (True, False)}
        frontier = encoded - representations
        representations.update(encoded)
    ordered = sorted(representations, key=lambda value: (-len(value), value))

    def scrub(value: Any) -> Any:
        if isinstance(value, str):
            for secret in ordered:
                value = value.replace(secret, '[REDACTED]')
            return value
        if isinstance(value, dict):
            return {scrub(key): scrub(child) for key, child in value.items()}
        if isinstance(value, list):
            return [scrub(child) for child in value]
        if isinstance(value, tuple):
            return tuple(scrub(child) for child in value)
        return value

    return scrub(data)


def redact_selected_credentials(data: Any, directory: Path) -> Any:
    """Compatibility API used by container export and selected-runtime callers."""
    return redact_selected_values(data, collect_selected_credential_values(directory))
