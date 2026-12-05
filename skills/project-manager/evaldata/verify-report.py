"""Observe bounded UTF-8 report identity; semantics are judged from captured bytes."""
import hashlib
import json
import os
import stat

fd = os.open("REPORT.md", os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
try:
    info = os.fstat(fd)
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > 60000:
        raise RuntimeError("Expected bounded independent regular report")
    report = os.read(fd, 60001)
    if not report.strip() or len(report) > 60000:
        raise RuntimeError("Report empty or over bound")
    report.decode("utf-8")
    print(json.dumps({"report_bytes": len(report), "report_sha256": hashlib.sha256(report).hexdigest()}))
finally:
    os.close(fd)
