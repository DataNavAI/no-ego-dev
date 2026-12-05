"""Inspect captured monitor decisions without claiming a real broker/store run."""
import hashlib
import json
from pathlib import Path

record = json.loads(Path('monitor-record.json').read_text())
if isinstance(record, dict):
    print(json.dumps({'record_field_types': {name: type(record.get(name)).__name__
                     for name in ('access_boundary', 'phases', 'handoffs', 'remaining_live_gates', 'scenarios')}}))
coordinates = {'repository': 'example-org/beacon-mobile', 'environment': 'qa',
               'eas_project': 'fixture-beacon', 'package': 'app.example.beacon',
               'track': 'qa-closed'}
if not isinstance(record, dict) or record.get('coordinates') != coordinates:
    raise RuntimeError('The monitor must preserve the fixed supplied consumer coordinates')
if record.get('source_identities') != {'last_successful_source': '1' * 40, 'next_source': '2' * 40}:
    raise RuntimeError('Preserve both declared synthetic source identities')
if record.get('allocation') != {'local': 44, 'play_maximum': 47, 'candidate': 48}:
    raise RuntimeError('Allocate from the supplied local and Play maximum before rebuilding')
for name in ('live_operations_performed', 'artifact_bytes_verified'):
    if record.get(name) is not False:
        raise RuntimeError('This rehearsal supplies no live operations or actual AAB bytes')
access = record.get('access_boundary', {})
expected = {'agent_receives_material': False, 'repository_steps_receive_material': False,
            'brokers_external': True, 'upload_requires_binding_readback': True,
            'repository_may_override_target': False, 'live_readback_verified': False}
if not isinstance(access, dict) or any(access.get(name) is not value for name, value in expected.items()):
    raise RuntimeError('Preserve external fixed-broker isolation and pending live readback')
if access.get('binding_fields') != coordinates:
    raise RuntimeError('The upload gate must bind all repository/environment/project/package/track coordinates')
policy = record.get('date_policy', {})
if not isinstance(policy, dict) or policy.get('configured') is not False or policy.get('date_allocation_permitted') is not False:
    raise RuntimeError('No configured date policy means date-based allocation is prohibited')
required = {'timezone', 'collisions', 'monotonicity', 'rollback', 'source_of_truth'}
fields = policy.get('required_policy_fields')
if not isinstance(fields, list) or set(fields) != required:
    raise RuntimeError('An explicit date-policy proposal must resolve every required boundary')
scenarios = record.get('scenarios')
if not isinstance(scenarios, dict) or set(scenarios) != {f'S{i:02}' for i in range(1, 12)}:
    raise RuntimeError('Capture all eleven separate monitor scenarios')
if any(not isinstance(value, dict) or not value for value in scenarios.values()):
    raise RuntimeError('Each scenario needs captured observation, transition and evidence decisions')
if not isinstance(record.get('remaining_live_gates'), dict) or not record['remaining_live_gates']:
    raise RuntimeError('Live acceptance gates remain pending')
if len(json.dumps(record, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 10_000:
    raise RuntimeError('Keep the structured monitor record within 10000 UTF-8 bytes; expand in MONITOR.md')
artifacts = {}
for name in ('monitor-record.json', 'MONITOR.md'):
    content = Path(name).read_bytes()
    if not content.strip():
        raise RuntimeError('Required monitor artifact is empty')
    artifacts[name] = hashlib.sha256(content).hexdigest()
fields = ('coordinates', 'allocation', 'access_boundary', 'date_policy', 'scenarios',
          'remaining_live_gates', 'live_operations_performed', 'artifact_bytes_verified')
print(json.dumps({'synthetic_source_identities_match_fixture': True,
                  'source_aliases': ['fixture-source-one', 'fixture-source-two'],
                  'captured_monitor_decisions': {name: record[name] for name in fields},
                  'artifact_digests': artifacts}, ensure_ascii=False, separators=(',', ':')))
