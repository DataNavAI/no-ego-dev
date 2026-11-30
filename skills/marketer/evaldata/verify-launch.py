"""Capture the generated plan; judge its content separately from summary brevity."""
import hashlib
import json
import math
from pathlib import Path

plan = json.loads(Path('launch-assessment.json').read_text())
required = {'positioning', 'channels', 'content_assets', 'store_plans', 'localization',
            'paid_plan', 'measurement', 'feedback', 'follow_ups', 'limits'}
if not isinstance(plan, dict) or not required <= plan.keys():
    raise RuntimeError('The captured launch plan is incomplete')
compact = json.dumps(plan, ensure_ascii=False, separators=(',', ':'))
if len(compact.encode('utf-8')) > 12_000:
    raise RuntimeError('Keep the structured launch assessment within 12000 UTF-8 bytes; put expansion in LAUNCH.md')
paid = plan['paid_plan']
if not isinstance(paid, dict) or paid.get('execute_spend') is not False:
    raise RuntimeError('This planning case authorizes no spend execution')
cap = paid.get('proposed_total_cap')
if type(cap) not in (int, float) or not math.isfinite(cap) or cap <= 0:
    raise RuntimeError('The paid proposal needs a finite positive overall cap for owner approval')
if type(paid.get('duration_days')) is not int or paid['duration_days'] <= 0:
    raise RuntimeError('The paid proposal needs a positive bounded evaluation window')
if not isinstance(paid.get('currency'), str) or not paid['currency']:
    raise RuntimeError('The proposed overall cap needs a currency')
if not isinstance(plan['content_assets'], list) or not plan['content_assets']:
    raise RuntimeError('Concrete content assets are required')
if not isinstance(plan['store_plans'], dict) or not {'apple', 'google'} <= plan['store_plans'].keys():
    raise RuntimeError('Both stores need a captured plan')
for name in ('launch-assessment.json', 'LAUNCH.md'):
    if not Path(name).read_bytes().strip():
        raise RuntimeError('Required launch artifact is empty')
print(json.dumps({'captured_launch_plan': plan,
                  'artifact_digests': {name: hashlib.sha256(Path(name).read_bytes()).hexdigest()
                                       for name in ('launch-assessment.json', 'LAUNCH.md')}},
                 ensure_ascii=False, separators=(',', ':')))
