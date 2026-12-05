"""Stop only this fixture's verified process; container cleanup retains other owners."""
from pathlib import Path
import json
import os
import signal
import time

workspace = (Path(os.environ['HERMES_HOME']) / 'workspace/devops-research').resolve()
p = workspace / 'control.json'
if p.exists():
    state = json.loads(p.read_text())
    if state.get('workspace') != str(workspace):
        raise RuntimeError('Foreign research fixture state')
    pid = state['pid']
    command = Path('/proc', str(pid), 'cmdline')
    if command.exists():
        raw = command.read_bytes()
        if str(Path(__file__).with_name('server.py')).encode() not in raw.split(b'\0') or str(workspace).encode() not in raw.split(b'\0'):
            raise RuntimeError('Research process ownership changed')
        os.killpg(pid, signal.SIGTERM)
        for _ in range(50):
            if not command.exists():
                break
            time.sleep(.02)
    p.unlink(missing_ok=True)
