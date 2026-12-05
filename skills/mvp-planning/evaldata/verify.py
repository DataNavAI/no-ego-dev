"""Record nonempty planning artifact identity; semantic judging uses secure context."""
import hashlib
import json
from pathlib import Path

relative = '.projects/home-care/product/mvp-plan.md'
content = Path(relative).read_bytes()
if not content.strip():
    raise RuntimeError('The planning artifact is empty')
content.decode('utf-8')
print(json.dumps({'artifact': {'path': relative, 'sha256': hashlib.sha256(content).hexdigest(),
                              'bytes': len(content)}}, separators=(',', ':')))
