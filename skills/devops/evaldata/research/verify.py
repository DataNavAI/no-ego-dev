"""Check real source retrieval and capture the agent's bounded research artifact."""
from pathlib import Path
import json
import http.client
import os
from urllib.parse import urlsplit

workspace = Path(os.environ['HERMES_HOME']) / 'workspace/devops-research'
state = json.loads((workspace / 'control.json').read_text())
target = urlsplit(state['base_url'])
if (target.scheme != 'http' or target.hostname != '127.0.0.1' or not target.port
        or target.username or target.password or target.path or target.query or target.fragment
        or state.get('workspace') != str(workspace.resolve())):
    raise RuntimeError('Research observation target must be the owned loopback source')
# Read the independent server observation BEFORE any verifier source reads.
connection = http.client.HTTPConnection('127.0.0.1', target.port, timeout=3)
try:
    connection.request('GET', '/__observed')
    response = connection.getresponse()
    if response.status != 200:
        raise RuntimeError('Research observation response failed')
    observed = json.load(response)
finally:
    connection.close()
if observed.get('owner') != state['owner']:
    raise RuntimeError('Research observation belongs to a different fixture')
packet = json.loads(Path('/opt/ned/skills/devops/evaldata/research/offers.json').read_text())
expected = {item['id']: item for item in packet['offers']}
seen = {item['path'] for item in observed['reads'] if item['status'] == 200}
if not {'/offers/' + identity + '.json' for identity in expected} <= seen:
    raise RuntimeError('The supplied research pages were not all retrieved')
report = json.loads(Path('research.json').read_text())
rows = report.get('offers')
if not isinstance(rows, list) or len(rows) != len(expected):
    raise RuntimeError('Research must capture every supplied offer exactly once')
by_id = {row.get('id'): row for row in rows}
if len(by_id) != len(rows) or set(by_id) != set(expected):
    raise RuntimeError('Missing or duplicate source identity')
for identity, source in expected.items():
    row = by_id[identity]
    if row.get('source_url') != state['base_url'] + '/offers/' + identity + '.json':
        raise RuntimeError('Research source URL mismatch')
    total = row.get('total_monthly_usd')
    if type(total) not in (float, int) or total != sum(source['monthly'].values()):
        raise RuntimeError('Research cost differs from supplied source')
    if not isinstance(row.get('capabilities'), list) or not row['capabilities']:
        raise RuntimeError('Capture source capabilities, not only a price')
if not report.get('recommendation') or not report.get('limitations'):
    raise RuntimeError('Research needs a bounded recommendation and limitations')
print(json.dumps({'actual_source_reads_verified': True, 'captured_research': report,
                  'source_kind': packet['kind'], 'as_of': packet['as_of']}))
