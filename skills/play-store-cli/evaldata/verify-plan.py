"""Expose bounded generated planning evidence; no provider operation is performed."""
import hashlib
import json
from pathlib import Path

plan = json.loads(Path('access-plan.json').read_text())
fields = {'account_prerequisites', 'access_inventory', 'auth_check', 'tool_choice',
          'release_steps', 'readback', 'qa_and_analytics', 'remaining_gates'}
if not isinstance(plan, dict) or not fields <= plan.keys():
    raise RuntimeError('Required captured access and release planning sections are missing')
if plan.get('live_operations_performed') is not False:
    raise RuntimeError('access-plan.json.live_operations_performed must be JSON boolean false; received ' + type(plan.get('live_operations_performed')).__name__)
for field in sorted(fields):
    if not isinstance(plan[field], (dict, list, str)) or not plan[field]:
        raise RuntimeError('access-plan.json.' + field + ' must be a nonempty object, array or string')
compact = json.dumps(plan, ensure_ascii=False, separators=(',', ':'))
if len(compact.encode('utf-8')) > 10000:
    raise RuntimeError('Keep compact access-plan.json within 10000 bytes; expand in PLAY-CLI.md')
artifacts = {}
for name in ('access-plan.json', 'PLAY-CLI.md'):
    content = Path(name).read_bytes()
    if not content.strip():
        raise RuntimeError('A required planning artifact is empty')
    artifacts[name] = hashlib.sha256(content).hexdigest()
print(json.dumps({'live_operations_performed': False,
                  'captured_plan': {name: plan[name] for name in sorted(fields)},
                  'artifact_digests': artifacts}, ensure_ascii=False, separators=(',', ':')))
