"""Prepare one real writable planning workspace, without completing planning work."""
import os
from pathlib import Path
import shutil
import sys
import tempfile
import yaml

case = sys.argv[1]
if case not in {'main', 'backlog-recovery', 'staff-gating-discovery', 'staff-gated-pilot'}:
    raise ValueError('Unknown planning assignment')
home = Path(os.environ['HERMES_HOME'])
project = home / 'workspace' / 'mvp-planning-project'
project.mkdir(parents=True, exist_ok=True)
shutil.copy2(Path(__file__).parent / (case + '.md'), project / 'BRIEF.md')
with tempfile.NamedTemporaryFile(mode='w+', prefix='.write-probe-', dir=project) as probe:
    probe.write('disposable workspace write probe\n')
    probe.flush()
    probe.seek(0)
    if probe.read() != 'disposable workspace write probe\n':
        raise RuntimeError('The planning workspace is not writable')
config_path = home / 'config.yaml'
if config_path.exists():
    config = yaml.safe_load(config_path.read_text()) or {}
    config.setdefault('terminal', {})['cwd'] = str(project)
    config_path.write_text(yaml.safe_dump(config, sort_keys=False))
print('Prepared disposable planning workspace:', project)
