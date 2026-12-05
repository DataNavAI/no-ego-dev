"""Capture the actual bounded PRD for semantic judging, not prose substring tests."""
import hashlib
import json
from pathlib import Path

path = Path('PRD.md')
if path.is_symlink() or not path.is_file():
    raise RuntimeError('Write the actual local PRD.md')
raw = path.read_bytes()
if not raw.strip() or len(raw) > 10000:
    raise RuntimeError('PRD must be nonempty and within its declared 10000-byte review boundary')
print(json.dumps({'actual_prd': raw.decode('utf-8'), 'sha256': hashlib.sha256(raw).hexdigest()}, ensure_ascii=False))
