"""Establish an actual disposable manual planning claim before agent execution."""
import json
import os
from pathlib import Path
import shutil
import subprocess

home = Path(os.environ['HERMES_HOME']).resolve()
project = home / 'workspace' / 'launchpad-planning'
project.mkdir(parents=True, exist_ok=True)
node = shutil.which('node')
if not node:
    raise RuntimeError('The source-bearing candidate Node CLI is required')
actor = 'agent:product-manager-eval-worker'
env = {**os.environ, 'NED_AGENT_HOME': str(home)}


def cli(*arguments):
    result = subprocess.run(  # noqa: S603 -- resolved Node, fixed candidate CLI, literal operations, owned returned IDs
        [node, '/opt/ned/bin/ned.js', *arguments, '--project', str(project),
         '--actor', actor, '--json'], env=env, capture_output=True, text=True,
        timeout=30, check=True,
    )
    return json.loads(result.stdout)


cli('task', 'init')
task = cli('task', 'create', 'Produce draft LaunchPad planning artifacts and boundary vignettes',
           '--description', 'Execute local planning only: draft PRD, scope, visual directions, interfaces, metrics, feedback/backlog and separate regulated/headless contracts. Self-review; no owner mock selection, release approval, actual provider/deployment or paid smoke.',
           '--request-id', 'product-manager-eval-worker-create')
cli('task', 'start', task['id'], '--request-id', 'product-manager-eval-worker-start')
saved = cli('task', 'get', task['id'])
if saved['assignee'] != actor or saved['status'] != 'claimed':
    raise RuntimeError('The disposable planning claim was not established')
(project / 'WORKER.md').write_text(
    '# Assigned manual planning worker\n\n'
    f"Task: {saved['id']}\nActor: {actor}\nProject: {project}\nNED_AGENT_HOME: {home}\n\n"
    'This is an already claimed manual execution job, not interactive NED Chat intake. '
    'Verify the actual claim, then execute its planning scope directly; do not queue '
    'a replacement or wait for a scheduler. No managed Core attempt is claimed. '
    'Write the requested durable draft artifacts here and prepare actual reviewable '
    'HTML/SVG visual directions. Preserve owner selection and release/provider/spend '
    'gates as pending. Complete this owned task only for its planning acceptance, '
    'never as a claim that the product shipped or its live checks passed.\n'
)
print(json.dumps({'manual_worker_task': saved['id'], 'actor': actor, 'status': saved['status']}))
