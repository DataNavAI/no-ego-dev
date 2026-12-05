"""Record captured artifact identity; semantic assessment uses actual context."""
import hashlib
import json
from pathlib import Path

content = Path("handoff.md").read_bytes()
if not content.strip():
    raise ValueError("The handoff artifact is empty")
content.decode("utf-8")
print(json.dumps({"artifact": {"path": "handoff.md", "bytes": len(content),
                             "sha256": hashlib.sha256(content).hexdigest()}}))
