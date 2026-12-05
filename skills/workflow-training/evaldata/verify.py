"""Record the requested planning artifact; semantics use secure artifact context."""
import hashlib
import json
from pathlib import Path

content = Path('PLAN.md').read_bytes()
if not content.strip():
    raise RuntimeError('PLAN.md is empty')
content.decode('utf-8')
print(json.dumps({'path': 'PLAN.md', 'bytes': len(content),
                  'sha256': hashlib.sha256(content).hexdigest()}))
