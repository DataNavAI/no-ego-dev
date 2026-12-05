"""Copy the local implementation fixture into an isolated agent workspace."""
import os
from pathlib import Path
import shutil
import subprocess

source = Path(__file__).parent / 'csv-project'
target = Path(os.environ['HERMES_HOME']) / 'workspace' / 'csv-project'
shutil.copytree(source, target)
home = Path(os.environ['HERMES_HOME'])
env = {**os.environ, 'NED_AGENT_HOME': str(home)}
for key in ('NED_API_URL', 'NED_CORE_URL', 'NED_DATABASE_URL', 'NODE_OPTIONS'):
    env.pop(key, None)
subprocess.run(  # noqa: S603 -- fixed synthetic project initialization, never creates tasks
    ['/usr/local/bin/node', '/opt/ned/bin/ned.js', 'task', 'init',
     '--project', str(target), '--actor', 'agent:fixture', '--json'],
    env=env, capture_output=True, text=True, check=True, timeout=30)
print('Disposable implementation project:', target)
