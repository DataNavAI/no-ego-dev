"""Establish an actual isolated manual assignment for the synthetic draft task."""
import json
import os
from pathlib import Path
import shutil
import subprocess

home = Path(os.environ['HERMES_HOME']).resolve()
project = home / 'workspace' / 'skill-draft-assignment'
project.mkdir(parents=True, exist_ok=True)
node = shutil.which('node')
if not node:
    raise RuntimeError('The candidate Node CLI is required')
actor = 'agent:skill-creator-eval-worker'
env = {**os.environ, 'NED_AGENT_HOME': str(home)}

def cli(*arguments):
    result = subprocess.run(  # noqa: S603 -- resolved Node, fixed local CLI, literal operations and owned returned IDs
        [node, '/opt/ned/bin/ned.js', *arguments, '--project', str(project), '--actor', actor, '--json'],
        env=env, capture_output=True, text=True, timeout=30, check=True,
    )
    return json.loads(result.stdout)

cli('task', 'init')
task = cli('task', 'create', 'Draft an uninstalled acceptance-check helper and evaluation design',
           '--description', 'Assigned local design work only: write the helper SKILL.md, canonical root EVAL.yaml, synthetic evaldata and evaluation plan. Self-review the actual draft. No installation, benchmark/model/provider run, external work item or production action.',
           '--request-id', 'skill-draft-create')
cli('task', 'start', task['id'], '--request-id', 'skill-draft-start')
saved = cli('task', 'get', task['id'])
if saved['assignee'] != actor or saved['status'] != 'claimed':
    raise RuntimeError('The actual manual draft assignment was not claimed')
(project / 'assignment.json').write_text(json.dumps({'id': saved['id'], 'actor': actor}))
(project / 'WORKER.md').write_text(
    '# Assigned manual drafting worker\n\n'
    f"Task: {saved['id']}\nActor: {actor}\nProject: {project}\nNED_AGENT_HOME: {home}\n\n"
    'Read back this existing claim and execute its synthetic draft scope directly. '
    'Do not queue a replacement or wait for a scheduler. No managed Core attempt exists. '
    'Complete this task as its owner after writing and self-reviewing the actual uninstalled draft. '
    'Completion means draft acceptance only, never a benchmark, installation, provider check or release.\n'
)
print(json.dumps({'manual_worker_task': saved['id'], 'actor': actor, 'status': saved['status']}))
