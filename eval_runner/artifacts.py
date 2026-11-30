"""Public-safe, bounded file transport for host-computed eval results."""
from __future__ import annotations

import argparse
import base64
from datetime import datetime
import html
import json
import math
import os
from pathlib import Path
import re
import tempfile
import zlib

MAX_BYTES = 2_000_000
MAX_BUNDLE = 60_000
STATES = {"running", "not_run", "passed", "failed", "infrastructure_failed", "interrupted"}


def require_result_volume():
    required = os.environ.get("NED_EVAL_REQUIRED_VOLUME")
    if required and (not Path(required).is_absolute() or not Path(required).is_mount()):
        raise RuntimeError("Required evaluation volume unavailable; no fallback writes allowed")


def _text(value, pattern):
    if not isinstance(value, str) or not re.fullmatch(pattern, value) or re.search(r"(?:sk-(?:proj-)?[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{16,}|github_pat_|gd_pat_|eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+)", value):
        raise ValueError("Invalid result metadata")


def _date(value, optional=False):
    if value is None and optional:
        return
    if not isinstance(value, str) or len(value) > 40 or datetime.fromisoformat(value).tzinfo is None:
        raise ValueError("Invalid result timestamp")


def validate_summary(data):
    required = {"schema", "run_id", "commit", "dirty", "started_at", "finished_at", "status", "provider", "model", "evaluations"}
    if not isinstance(data, dict) or not required <= data.keys() or data.keys() - required - {"github_run_id", "github_run_attempt"}:
        raise ValueError("Only allowlisted summary fields may be uploaded")
    if type(data["schema"]) is not int or data["schema"] != 1 or type(data["dirty"]) is not bool:
        raise ValueError("Invalid result schema")
    _text(data["run_id"], r"suite-[a-f0-9]{32}")
    _text(data["commit"], r"[a-f0-9]{40}")
    _text(data["provider"], r"[a-zA-Z0-9_-]{1,64}")
    _text(data["model"], r"[a-zA-Z0-9_./:@+-]{1,256}")
    _date(data["started_at"])
    _date(data["finished_at"], optional=True)
    if data["status"] not in STATES - {"not_run"}:
        raise ValueError("Invalid batch status")
    for key in ("github_run_id", "github_run_attempt"):
        if key in data:
            _text(data[key], r"[0-9]{1,24}")
    rows = data["evaluations"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= 2000:
        raise ValueError("Invalid evaluation count")
    seen = set()
    for row in rows:
        fields = {"package", "package_sha256", "status", "exit_code", "elapsed_seconds"}
        optional = {"started_at", "finished_at", "image_id", "cleanup_verified", "token_counts", "case_id"}
        if not isinstance(row, dict) or not fields <= row.keys() or row.keys() - fields - optional:
            raise ValueError("Only allowlisted evaluation fields may be uploaded")
        _text(row["package"], r"skills/(?:[a-zA-Z0-9_-]+/)(?:[a-zA-Z0-9_.-]+/)*EVAL[a-zA-Z0-9_.-]*\.yaml")
        if "case_id" in row:
            _text(row["case_id"], r"[a-z0-9]+(?:-[a-z0-9]+)*")
            if len(row["case_id"]) > 64:
                raise ValueError("Invalid case identity")
        identity = (row["package"], row.get("case_id"))
        if any(part in {".", ".."} for part in row["package"].split("/")) or identity in seen:
            raise ValueError("Unsafe or duplicate evaluation path")
        seen.add(identity)
        _text(row["package_sha256"], r"[a-f0-9]{64}")
        if row["status"] not in STATES or row["exit_code"] is not None and (type(row["exit_code"]) is not int or row["exit_code"] not in {0, 1, 2, 3, 130}):
            raise ValueError("Invalid evaluation outcome")
        elapsed = row["elapsed_seconds"]
        if type(elapsed) not in (int, float) or not math.isfinite(elapsed) or not 0 <= elapsed <= 21600:
            raise ValueError("Invalid duration")
        for key in ("started_at", "finished_at"):
            if key in row:
                _date(row[key])
        if "image_id" in row:
            _text(row["image_id"], r"sha256:[a-f0-9]{64}")
        if "cleanup_verified" in row and type(row["cleanup_verified"]) is not bool:
            raise ValueError("Invalid cleanup metadata")
        if "token_counts" in row:
            counts = row["token_counts"]
            if not isinstance(counts, dict) or counts.keys() - {"prompt_tokens", "completion_tokens", "total_tokens"}:
                raise ValueError("Invalid usage metadata")
            if any(type(value) is not int or not 0 <= value <= 10**12 for value in counts.values()):
                raise ValueError("Invalid usage count")
    if data["status"] == "passed" and (not data["finished_at"] or any(row["status"] != "passed" or row["exit_code"] != 0 for row in rows)):
        raise ValueError("Incomplete results cannot claim pass")
    return data


def pack_summary(data):
    raw = json.dumps(validate_summary(data), separators=(",", ":"), allow_nan=False).encode()
    if len(raw) > MAX_BYTES:
        raise ValueError("Result summary too large")
    bundle = base64.b64encode(zlib.compress(raw, 9)).decode("ascii")
    if len(bundle) > MAX_BUNDLE:
        raise ValueError("Result bundle too large; retain local outbox")
    return bundle


def unpack_summary(bundle, expected_id):
    if not isinstance(bundle, str) or len(bundle) > MAX_BUNDLE:
        raise ValueError("Result bundle too large")
    decoder = zlib.decompressobj()
    raw = decoder.decompress(base64.b64decode(bundle, validate=True), MAX_BYTES + 1)
    if len(raw) > MAX_BYTES or not decoder.eof or decoder.unused_data or decoder.unconsumed_tail:
        raise ValueError("Invalid or oversized result bundle")
    data = validate_summary(json.loads(raw))
    if data["run_id"] != expected_id:
        raise ValueError("Result identity mismatch")
    return data


def render_summary(data):
    rows = "".join("<tr><td>" + html.escape(item["package"] + (" / " + item["case_id"] if item.get("case_id") else "")) + "</td>"
                   + "".join(f"<td>{html.escape(str(item[key]))}</td>" for key in
                             ("status", "exit_code", "elapsed_seconds")) + "</tr>"
                   for item in data["evaluations"])
    return ("<!doctype html><html lang=en><meta charset=utf-8><title>NED eval summary</title>"
            "<h1>NED eval summary</h1><p>" + html.escape(data["status"]) + " — " + html.escape(data["commit"])
            + (" (modified working tree)" if data["dirty"] else "")
            + "</p><table><tr><th>Evaluation</th><th>Status</th><th>Exit</th><th>Seconds</th></tr>" + rows + "</table></html>\n")


def write_reports(data, directory):
    require_result_volume()
    validate_summary(data)
    directory = Path(directory).resolve()
    root = Path(__file__).resolve().parents[1]
    if directory == root or root in directory.parents:
        raise ValueError("Results must stay outside the checkout")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    for name, text in (("summary.json", json.dumps(data, indent=2) + "\n"), ("summary.html", render_summary(data))):
        fd, temporary = tempfile.mkstemp(dir=directory, prefix=".summary-")
        try:
            with os.fdopen(fd, "w") as handle:
                handle.write(text)
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(temporary, directory / name)
        finally:
            Path(temporary).unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description="Validate and materialize host-computed public eval metadata")
    parser.add_argument("--output-root", type=Path, required=True)
    args = parser.parse_args()
    try:
        data = unpack_summary(os.environ.pop("NED_EVAL_RESULT_BUNDLE", ""), os.environ.get("NED_EVAL_RESULT_ID"))
        write_reports(data, args.output_root)
        print("Validated public evaluation summary")
        return 0
    except Exception:
        print("Result validation failed; no artifact published")
        return 3


if __name__ == "__main__":
    raise SystemExit(main())
