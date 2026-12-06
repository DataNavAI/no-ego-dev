"""Capture a portable draft payload and validate wiring without grading prose."""
import hashlib
import json
import os
from pathlib import Path, PureWindowsPath
import stat
import sys

import yaml

sys.path.insert(0, "/opt/ned")
from eval_runner.core import eval_case_ids, load_eval  # noqa: E402 -- actual candidate engine boundary

root = Path("draft-artifacts/product-development")
for parent in (root.parent, root):
    if parent.is_symlink() or not parent.is_dir():
        raise RuntimeError("The draft must use local nonsymlink directories")
fixed = {"SKILL.md", "EVAL.yaml", "DISPOSITION.md", "IMPLEMENTATION.md"}
reserved = fixed | {"SUPPORT.json"}


def read_regular(path, limit):
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        info = os.fstat(descriptor)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > limit:
            raise RuntimeError("Draft artifact is not a bounded independent regular file")
        data = os.read(descriptor, limit + 1)
        if len(data) > limit:
            raise RuntimeError("Draft artifact exceeds the byte bound")
        return data
    finally:
        os.close(descriptor)


def record(data):
    return {"text": data.decode("utf-8"), "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest()}


files = {name: record(read_regular(root / name, 32768)) for name in sorted(fixed)}
if any(not item["text"].strip() for item in files.values()):
    raise RuntimeError("A required draft document is empty")
fixed_bytes = sum(item["bytes"] for item in files.values())
if fixed_bytes > 32768:
    raise RuntimeError("The four draft documents exceed32768 bytes")
payload_data = read_regular(root / "SUPPORT.json", 32768)
payload_text = payload_data.decode("utf-8")
# The transport is a flat object of strings. Reject nested containers before
# JSON decoding so malicious depth cannot consume the interpreter's stack.
in_string = False
escaped = False
depth = 0
for character in payload_text:
    if in_string:
        if escaped:
            escaped = False
        elif character == "\\":
            escaped = True
        elif character == '"':
            in_string = False
    elif character == '"':
        in_string = True
    elif character in "{[":
        depth += 1
        if depth > 1:
            raise RuntimeError("SUPPORT.json must be a flat object of strings")
    elif character in "}]":
        depth -= 1


def unique_pairs(pairs):
    values = {}
    for name, value in pairs:
        if name in values:
            raise RuntimeError("Duplicate SUPPORT.json path")
        values[name] = value
    return values


payload = json.loads(payload_text, object_pairs_hook=unique_pairs)
if not isinstance(payload, dict) or len(payload) + len(fixed) > 128:
    raise RuntimeError("SUPPORT.json must describe at most124 support files")
for name, text in payload.items():
    if not isinstance(name, str) or not isinstance(text, str):
        raise RuntimeError("Support paths and contents must be strings")
    parts = name.split("/")
    if (not name or len(name.encode("utf-8")) > 512 or len(parts) > 8
            or any(part in {"", ".", ".."} for part in parts)
            or "\\" in name or any(ord(char) < 32 or ord(char) == 127 for char in name)
            or PureWindowsPath(name).drive or name.startswith("/")
            or parts[0] in reserved):
        raise RuntimeError("Unsafe, non-normalized or reserved support path")
    if any("/".join(parts[:index]) in payload for index in range(1, len(parts))):
        raise RuntimeError("Support file/directory paths conflict")
    files[name] = record(text.encode("utf-8"))
additional_bytes = sum(item["bytes"] for name, item in files.items() if name not in fixed)
if additional_bytes > 16384 or fixed_bytes + additional_bytes > 49152:
    raise RuntimeError("Draft support payload exceeds its complete evidence budget")
# All paths and budgets are checked before any writes. These are data-only
# copies inside the runner-owned verifier snapshot, never executable inputs.
for name in sorted(payload):
    destination = root / name
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("xb") as handle:
        handle.write(payload[name].encode("utf-8"))
guide = files["SKILL.md"]["text"]
if not guide.startswith("---\n"):
    raise RuntimeError("Draft guide requires YAML frontmatter")
frontmatter = yaml.safe_load(guide.split("---", 2)[1])
if not isinstance(frontmatter, dict) or any(
        not isinstance(frontmatter.get(field), str) or not frontmatter[field].strip()
        for field in ("name", "description")):
    raise RuntimeError("Draft frontmatter needs name and description")
cases = []
for case_id in eval_case_ids(root / "EVAL.yaml"):
    definition = load_eval(root / "EVAL.yaml", case_id=case_id)
    fixture = None
    if definition.fixture_path is not None:
        fixture = definition.fixture_path.relative_to(root.resolve()).as_posix()
        if not fixture.startswith("evaldata/") or fixture not in payload:
            raise RuntimeError("Declared draft fixtures must be in the support payload under evaldata")
    cases.append({"id": case_id, "fixture": fixture})
evidence = {
    "draft_root": root.as_posix(), "complete_package_bytes": fixed_bytes + additional_bytes,
    "support_payload_bytes": len(payload_data),
    "support_payload_sha256": hashlib.sha256(payload_data).hexdigest(),
    "cases_loaded": cases,
    "fixed_artifacts": {name: {key: value for key, value in files[name].items() if key != "text"}
                        for name in sorted(fixed)},
    "additional_artifacts": {name: item for name, item in files.items() if name not in fixed},
    "scope": "Portable draft structure and captured bytes only; no semantic pass, model run or publication claimed.",
}
output = json.dumps(evidence, ensure_ascii=False, separators=(",", ":"))
if len(output.encode("utf-8")) > 60000:
    raise RuntimeError("Complete additional evidence exceeds60000 serialized bytes")
print(output)
