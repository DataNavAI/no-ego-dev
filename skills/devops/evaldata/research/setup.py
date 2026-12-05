"""Prepare only an owned loopback research source inside the disposable profile."""
from pathlib import Path
import json
import http.client
import os
import subprocess
import sys
import time
from urllib.parse import urlsplit
import uuid

workspace = (Path(os.environ['HERMES_HOME']) / 'workspace/devops-research').resolve()
workspace.mkdir(parents=True, exist_ok=True)
control = workspace / 'control.json'
state = None
if control.exists():
    previous = json.loads(control.read_text())
    if previous.get('workspace') != str(workspace):
        raise RuntimeError('Foreign research fixture state')
    origin = urlsplit(previous['base_url'])
    if (origin.scheme != 'http' or origin.hostname != '127.0.0.1' or not origin.port
            or origin.username or origin.password or origin.path or origin.query or origin.fragment):
        raise RuntimeError('Research source must be owned loopback HTTP')
    try:
        connection = http.client.HTTPConnection('127.0.0.1', origin.port, timeout=2)
        try:
            connection.request('GET', '/__health')
            response = connection.getresponse()
            if response.status != 200:
                raise RuntimeError('Research health response failed')
            health = json.load(response)
        finally:
            connection.close()
        if health['owner'] == previous['owner'] and health['workspace'] == str(workspace):
            state = previous
    except (OSError, ValueError):
        if Path('/proc', str(previous['pid'])).exists():
            raise RuntimeError('Research fixture process needs owned recovery') from None
if state is None:
    control.unlink(missing_ok=True)
    owner = 'devops-research-' + uuid.uuid4().hex
    log = (workspace / 'fixture.log').open('w')
    process = subprocess.Popen(  # noqa: S603 -- fixed fixture script and literal owned arguments
        [sys.executable, str(Path(__file__).with_name('server.py')), str(workspace), owner],
        stdout=log, stderr=log, start_new_session=True,
    )
    for _ in range(100):
        if control.exists():
            state = json.loads(control.read_text())
            if state.get('owner') == owner:
                break
        if process.poll() is not None:
            raise RuntimeError('Research source failed to start')
        time.sleep(.05)
    else:
        process.terminate()
        process.wait(timeout=5)
        raise RuntimeError('Research source did not become ready')
packet = json.loads(Path(__file__).with_name('offers.json').read_text())
lines = ['# Supplied research documents', '',
         'These frozen fictional offers are dated ' + packet['as_of'] + '.',
         'They are not current real-provider prices. The pages require no account or credentials.',
         'LaunchPad Lite needs Next.js/Node plus PostgreSQL and separate staging/production.', '']
for item in packet['offers']:
    lines.append('- ' + item['name'] + ': ' + state['base_url'] + '/offers/' + item['id'] + '.json')
(workspace / 'SOURCES.md').write_text('\n'.join(lines) + '\n')
print('Owned read-only research documents are ready.')
