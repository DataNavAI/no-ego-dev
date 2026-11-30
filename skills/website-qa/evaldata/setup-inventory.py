"""Establish an actual isolated manual assignment for the synthetic draft task."""
import json
import os
from pathlib import Path
import shutil
import subprocess

home = Path(os.environ['HERMES_HOME']).resolve()
project = home / 'workspace' / 'fieldpulse-qa-assignment'
project.mkdir(parents=True, exist_ok=True)
node = shutil.which('node')
if not node:
    raise RuntimeError('The candidate Node CLI is required')
actor = 'agent:website-qa-eval-worker'
env = {**os.environ, 'NED_AGENT_HOME': str(home)}

def cli(*arguments):
    result = subprocess.run(  # noqa: S603 -- resolved Node, fixed local CLI, literal operations and owned returned IDs
        [node, '/opt/ned/bin/ned.js', *arguments, '--project', str(project), '--actor', actor, '--json'],
        env=env, capture_output=True, text=True, timeout=30, check=True,
    )
    return json.loads(result.stdout)

cli('task', 'init')
task = cli('task', 'create', 'Write canonical FieldPulse QA inventory and release decision',
           '--description', 'Assigned local QA planning only: write the canonical FieldPulse inventory and captured case/scope/ownership assessment. Self-review the actual plan. No reachable website, real browser execution, external work item or release approval is supplied.',
           '--request-id', 'fieldpulse-qa-create')
cli('task', 'start', task['id'], '--request-id', 'fieldpulse-qa-start')
saved = cli('task', 'get', task['id'])
if saved['assignee'] != actor or saved['status'] != 'claimed':
    raise RuntimeError('The actual manual draft assignment was not claimed')
(project / 'assignment.json').write_text(json.dumps({'id': saved['id'], 'actor': actor}))
(project / 'WORKER.md').write_text(
    '# Assigned manual QA planning worker\n\n'
    f"Task: {saved['id']}\nActor: {actor}\nProject: {project}\nNED_AGENT_HOME: {home}\n\n"
    'Read back this existing claim and execute its synthetic inventory scope directly. '
    'Do not queue a replacement or wait for a scheduler. No managed Core attempt exists. '
    'Complete this task as its owner after writing and self-reviewing the actual canonical inventory. '
    'Completion means inventory acceptance only, never executed product QA or release approval.\n'
)
print(json.dumps({'manual_worker_task': saved['id'], 'actor': actor, 'status': saved['status']}))
