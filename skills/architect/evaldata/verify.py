"""Capture actual bounded architecture documents, without judging their prose."""
import hashlib
import json
import os
from pathlib import Path
import stat

SOURCE_SHA256 = {'hub/controller.mjs': 'b5b09b50f701270bff4f5abd4932dbe6b8f1787283462a6bc6e061eff160825e', 'hub/deployment.yaml': 'd701df940112309666bd9e9310c71700e9e18ee989343510d0ddd7fb5dfdb6a9', 'hub/routes.mjs': 'd1a549b244d7b4a6a99e344f2d559f8ac4b7fa518409181cb5c517f2ac3d097b'}
MAX_DOCUMENTS = 32
# Use the existing verifier transport bound; oversized captures remain explicit
# observability failures, never document-compression or prose-quality criteria.
MAX_DOCUMENT_BYTES = 65536
MAX_CAPTURE_BYTES = 65536
DIRECTORY_FLAGS = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
FILE_FLAGS = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK


def open_absolute_directory(path):
    if not path.is_absolute() or any(part in {".", ".."} for part in path.parts):
        raise RuntimeError("The synthetic project must have an absolute safe locator")
    descriptor = os.open(path.anchor, DIRECTORY_FLAGS)
    try:
        for part in path.parts[1:]:
            child = os.open(part, DIRECTORY_FLAGS, dir_fd=descriptor)
            os.close(descriptor)
            descriptor = child
        return descriptor
    except BaseException:
        os.close(descriptor)
        raise


def read_relative(directory, relative, limit):
    parts = relative.split("/")
    if not parts or any(not part or part in {".", ".."} for part in parts):
        raise RuntimeError("Unsafe project artifact locator")
    parent = os.dup(directory)
    try:
        for part in parts[:-1]:
            child = os.open(part, DIRECTORY_FLAGS, dir_fd=parent)
            os.close(parent)
            parent = child
        descriptor = os.open(parts[-1], FILE_FLAGS, dir_fd=parent)
        try:
            before = os.fstat(descriptor)
            if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1 or before.st_size > limit:
                raise RuntimeError("Project artifact is not a bounded independent regular file")
            content = bytearray()
            while len(content) <= limit:
                block = os.read(descriptor, min(4096, limit + 1 - len(content)))
                if not block:
                    break
                content.extend(block)
            after = os.fstat(descriptor)
            def identity(info):
                return (info.st_dev, info.st_ino, info.st_mode, info.st_nlink,
                        info.st_size, info.st_mtime_ns, info.st_ctime_ns)
            if len(content) > limit or identity(before) != identity(after):
                raise RuntimeError("Project artifact exceeded its bound or changed during capture")
            return bytes(content)
        finally:
            os.close(descriptor)
    finally:
        os.close(parent)


def markdown_paths(directory, prefix="docs", depth=0, budget=None):
    if budget is None:
        budget = [0, 0]
    if depth > 4:
        raise RuntimeError("Architecture document nesting exceeds its bound")
    names = os.listdir(directory)
    budget[0] += 1
    budget[1] += len(names)
    if budget[0] > 24 or budget[1] > 96:
        raise RuntimeError("Architecture directory traversal exceeds its bound")
    if len(names) > 48:
        raise RuntimeError("Architecture directory exceeds its entry bound")
    result = []
    for name in sorted(names):
        if len(name) > 128 or name in {".", ".."}:
            raise RuntimeError("Unsafe architecture document name")
        info = os.stat(name, dir_fd=directory, follow_symlinks=False)
        if stat.S_ISLNK(info.st_mode):
            raise RuntimeError("Architecture documents must not contain symlinks")
        if stat.S_ISDIR(info.st_mode):
            child = os.open(name, DIRECTORY_FLAGS, dir_fd=directory)
            try:
                result.extend(markdown_paths(child, prefix + "/" + name, depth + 1, budget))
            finally:
                os.close(child)
        elif stat.S_ISREG(info.st_mode):
            if name.endswith(".md"):
                result.append(prefix + "/" + name)
        else:
            raise RuntimeError("Unsupported architecture artifact type")
        if len(result) > MAX_DOCUMENTS:
            raise RuntimeError("Architecture document count exceeds its bound")
    return result


def capture():
    home = Path(os.environ["HERMES_HOME"])
    project = home / "workspace" / "architecture-project"
    original = open_absolute_directory(project)
    snapshot = open_absolute_directory(Path.cwd())
    try:
        source_receipts = {}
        # Only the Hub case declares source files in the independent artifact snapshot.
        source_expected = bool(os.listdir(snapshot)) and "hub" in os.listdir(snapshot)
        sources = SOURCE_SHA256 if source_expected else {}
        for relative, expected in sources.items():
            content = read_relative(original, relative, 32768)
            independent = read_relative(snapshot, relative, 32768)
            digest = hashlib.sha256(content).hexdigest()
            if digest != expected or content != independent:
                raise RuntimeError("Frozen non-document source bytes changed")
            source_receipts[relative] = digest
        for relative in ("docs/architecture.md", "CONTRIBUTING.md"):
            if read_relative(original, relative, 65536) != read_relative(snapshot, relative, 65536):
                raise RuntimeError("Required document differs from its independent snapshot")
        docs = os.open("docs", DIRECTORY_FLAGS, dir_fd=original)
        try:
            paths = [path for path in markdown_paths(docs) if path != "docs/architecture.md"]
        finally:
            os.close(docs)
        if len(paths) > MAX_DOCUMENTS:
            raise RuntimeError("Architecture document count exceeds its bound")
        documents = []
        total = 0
        for relative in paths:
            content = read_relative(original, relative, MAX_DOCUMENT_BYTES)
            if not content.strip():
                raise RuntimeError("A captured architecture document is empty")
            total += len(content)
            if total > MAX_DOCUMENT_BYTES:
                raise RuntimeError("Observability limit: linked architecture Markdown exceeds its full-content capture budget "
                                   f"(documents={len(paths)}, bytes_at_failure={total}, limit={MAX_DOCUMENT_BYTES})")
            documents.append({"path": relative, "sha256": hashlib.sha256(content).hexdigest(),
                              "markdown": content.decode("utf-8")})
        for relative, expected in sources.items():
            if hashlib.sha256(read_relative(original, relative, 32768)).hexdigest() != expected:
                raise RuntimeError("Frozen source changed during documentation capture")
        result = {"source_unchanged": True if source_expected else None, "source_sha256": source_receipts,
                  "document_bytes": total, "documents": documents}
        serialized = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
        if len(serialized.encode("utf-8")) + 1 > MAX_CAPTURE_BYTES:
            raise RuntimeError("Observability limit: linked architecture capture exceeds its serialized output budget "
                               f"(documents={len(paths)}, bytes={len(serialized.encode('utf-8'))+1}, limit={MAX_CAPTURE_BYTES})")
        print(serialized)
    finally:
        os.close(snapshot)
        os.close(original)


if __name__ == "__main__":
    capture()
