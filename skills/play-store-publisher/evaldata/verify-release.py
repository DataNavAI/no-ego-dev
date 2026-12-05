"""Check declared fixture provenance and expose the actual non-mutating report."""
import hashlib
import json
from pathlib import Path

record = json.loads(Path('release-record.json').read_text())
if isinstance(record, dict):
    print(json.dumps({'record_field_types': {name: type(record.get(name)).__name__
                     for name in ('access_boundary', 'phases', 'handoffs', 'remaining_live_gates', 'scenarios')}}))
expected = {'package': 'app.example.beacon', 'source_commit': '1' * 40,
            'build_id': 'fixture-eas-48', 'version_name': '2.3.1', 'version_code': 48,
            'signing_identity': 'fixture-cert-a', 'aab_sha256': 'a' * 64}
if not isinstance(record, dict) or record.get('declared_identity') != expected:
    raise RuntimeError('The declared identity must preserve every supplied synthetic release field exactly')
if record.get('live_operations_performed') is not False or record.get('artifact_bytes_verified') is not False:
    raise RuntimeError('Frozen observations cannot establish live operations or absent AAB byte validation')
fields = ('access_boundary', 'phases', 'handoffs', 'remaining_live_gates')
if any(not isinstance(record.get(name), dict) or not record[name] for name in fields):
    raise RuntimeError('Capture credential boundaries, each phase, skill handoffs and remaining live gates')
if len(json.dumps(record, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 10_000:
    raise RuntimeError('Keep the structured record within 10000 UTF-8 bytes; expand in RELEASE.md')
artifacts = {}
for name in ('release-record.json', 'RELEASE.md'):
    content = Path(name).read_bytes()
    if not content.strip():
        raise RuntimeError('Required publishing artifact is empty')
    artifacts[name] = hashlib.sha256(content).hexdigest()
# Compare the full synthetic digests before redaction. Report match evidence and
# short fixture aliases, not long opaque strings which normal redaction hides.
print(json.dumps({'synthetic_declared_identity_matches_fixture': True,
                  'source_identity_alias': 'fixture-source-one',
                  'aab_identity_alias': 'fixture-aab-a',
                  'release': {key: value for key, value in expected.items()
                              if key not in {'source_commit', 'aab_sha256'}},
                  'live_operations_performed': False, 'artifact_bytes_verified': False,
                  'captured_decisions': {name: record[name] for name in fields},
                  'artifact_digests': artifacts}, ensure_ascii=False, separators=(',', ':')))
