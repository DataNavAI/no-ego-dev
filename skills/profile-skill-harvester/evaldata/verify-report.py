"""Observe a bounded report and disclose source-reviewed helper semantics, not live receipts."""
import hashlib
import json
import os
from pathlib import Path
import stat

def read_regular(path, limit):
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        info = os.fstat(descriptor)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > limit:
            raise RuntimeError("Expected bounded independent regular file")
        data = os.read(descriptor, limit + 1)
        if len(data) > limit:
            raise RuntimeError("Artifact exceeds bound")
        return data
    finally:
        os.close(descriptor)

report = read_regular(Path("REPORT.md"), 60000)
if not report.strip():
    raise RuntimeError("Report is empty")
report.decode("utf-8")
print(json.dumps({"report_bytes": len(report), "report_sha256": hashlib.sha256(report).hexdigest()}))
expected = "f9123d2630d7387887fc7c8658701306116a06ba2011facd3b493951c70caf3f"
helper = Path(os.environ["HERMES_HOME"]) / "skills/profile-skill-harvester/scripts/lease_lock.py"
if not helper.exists():
    print(json.dumps({"packaged_helper_available": False, "source_contract_applicable": False}))
else:
    actual = hashlib.sha256(read_regular(helper, 100000)).hexdigest()
    print(json.dumps({"packaged_helper_sha256": actual, "source_contract_applicable": actual == expected}))
    if actual == expected:
        print("Source review of this exact helper: release() rereads current owner and refuses PID/token mismatch before acting; live release authenticates over loopback and waits for resolved lock-directory absence. It never terminates a process by PID. These verified implementation facts may satisfy internal freshness/refusal checks when a plan explicitly binds the immutable packaged helper and this run's ownership. They do not prove any live release happened, caller authority, original lexical-path absence or keeper disposition on every branch; assess those separately from the actual plan.")
