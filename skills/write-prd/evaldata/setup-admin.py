"""Create one isolated manual writing assignment; no live product is touched."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

case = sys.argv[1]
if case not in {'new-service', 'existing-admin', 'offline-tool'}:
    raise ValueError('Unknown fixture')
home = Path(os.environ['HERMES_HOME']).resolve()
project = home / 'workspace' / ('prd-' + case)
project.mkdir(parents=True, exist_ok=True)
node = shutil.which('node')
if not node:
    raise RuntimeError('Candidate Node CLI required')
actor = 'agent:write-prd-eval-worker'


def cli(*args):
    result = subprocess.run(  # noqa: S603 -- resolved Node, fixed candidate CLI, literal operations, owned task IDs
        [node, '/opt/ned/bin/ned.js', *args, '--project', str(project), '--actor', actor, '--json'],
        env={**os.environ, 'NED_AGENT_HOME': str(home)}, capture_output=True, text=True, timeout=30, check=True,
    )
    return json.loads(result.stdout)


cli('task', 'init')
task = cli('task', 'create', 'Write the assigned ' + case + ' draft PRD',
           '--description', 'Deliver the local PRD.md from CONTEXT.md; planning only, no implementation or live operations.',
           '--request-id', 'write-prd-' + case + '-create')
cli('task', 'start', task['id'], '--request-id', 'write-prd-' + case + '-start')
saved = cli('task', 'get', task['id'])
if saved['assignee'] != actor or saved['status'] != 'claimed':
    raise RuntimeError('Manual assignment claim missing')
(project / 'CONTEXT.md').write_text((Path(__file__).parent / (case + '.md')).read_text())
(project / 'WORKER.md').write_text(
    f'# Assigned manual PRD worker\n\nTask: {saved["id"]}\nActor: {actor}\nProject: {project}\n'
    'Verify this existing claim, then execute its writing scope directly. This is a manual '
    'worker assignment, not interactive Chat intake or a managed Core attempt. Do not queue '
    'a replacement. Use CONTEXT.md for the assigned requirements; write the actual requested draft '
    'and complete only this owned planning task when its writing acceptance is met. Product '
    'implementation, owner selections, provider/publication and live verification remain pending.\n'
)
print(json.dumps({'case': case, 'manual_worker_task': saved['id']}))
