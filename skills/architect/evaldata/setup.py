"""Prepare one disposable architecture assignment with its actual neutral inputs."""
import os
from pathlib import Path
import shutil
import sys
import tempfile
import yaml

case = sys.argv[1]
if case not in {'main', 'hub-documentation', 'catalog-publish-flow', 'data-governance'}:
    raise ValueError('Unknown architecture assignment')
home = Path(os.environ['HERMES_HOME'])
project = home / 'workspace' / 'architecture-project'
project.mkdir(parents=True, exist_ok=True)
fixtures = Path(__file__).parent
shutil.copy2(fixtures / (case + '.md'), project / 'BRIEF.md')
if case == 'hub-documentation':
    shutil.copytree(fixtures / 'project' / 'hub', project / 'hub', dirs_exist_ok=True)
contributing = project / 'CONTRIBUTING.md'
if not contributing.exists():
    contributing.write_text('# Documentation project\n\nMaintain canonical architecture and API documentation under docs and link it here.\n')
with tempfile.NamedTemporaryFile(mode='w+', prefix='.write-probe-', dir=project) as probe:
    probe.write('disposable architecture workspace\n')
    probe.flush()
    probe.seek(0)
    if probe.read() != 'disposable architecture workspace\n':
        raise RuntimeError('Architecture workspace is not writable')
configuration = home / 'config.yaml'
if configuration.exists():
    config = yaml.safe_load(configuration.read_text()) or {}
    config.setdefault('terminal', {})['cwd'] = str(project)
    configuration.write_text(yaml.safe_dump(config, sort_keys=False))
print('Prepared disposable architecture workspace:', project)
