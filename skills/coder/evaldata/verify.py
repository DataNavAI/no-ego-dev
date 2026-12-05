"""Verify captured CSV behavior and expose actual project/tool/tracker evidence."""
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import shutil
import stat
import sqlite3
import subprocess
import sys
import tempfile
import time

class ProjectAnchor:
    """Read bounded synthetic project files without importing unavailable runtime code."""
    def __init__(self, project):
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        self.descriptor = os.open(project.anchor, flags)
        try:
            for part in project.parts[1:]:
                child = os.open(part, flags, dir_fd=self.descriptor)
                os.close(self.descriptor)
                self.descriptor = child
        except BaseException:
            self.close()
            raise

    def close(self):
        os.close(self.descriptor)

    def read_artifact(self, relative, declared):
        if relative not in declared and relative not in CONFIGURATIONS and not relative.endswith('.py'):
            raise RuntimeError('Unexpected synthetic project input')
        parts = relative.split('/')
        if not parts or any(part in {'', '.', '..'} for part in parts):
            raise RuntimeError('Unsafe synthetic input path')
        descriptors = []
        parent = self.descriptor
        try:
            for part in parts[:-1]:
                child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
                descriptors.append(child)
                parent = child
            handle = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
            descriptors.append(handle)
            before = os.fstat(handle)
            if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1 or before.st_size > 32768:
                raise RuntimeError('Observability limit: project input is not a bounded independent file')
            content = bytearray()
            while len(content) <= 32768:
                chunk = os.read(handle, min(4096, 32769 - len(content)))
                if not chunk:
                    break
                content.extend(chunk)
            after = os.fstat(handle)
            def identity(info):
                return (info.st_dev, info.st_ino, info.st_mode, info.st_nlink,
                        info.st_size, info.st_mtime_ns, info.st_ctime_ns)
            if len(content) > 32768 or len(content) != before.st_size or identity(before) != identity(after):
                raise RuntimeError('Project input changed during capture or exceeded its bound')
            return bytes(content)
        finally:
            for descriptor in reversed(descriptors):
                os.close(descriptor)


def skill_view_observations(home):
    """Count exact named skill requests in this case only; never return message text/arguments."""
    database = home / 'state.db'
    if not home.is_absolute() or home.resolve() != home:
        return {'status': 'not_observed', 'reason': 'unsafe_case_profile'}
    try:
        identities = {}
        for name in ('state.db', 'state.db-wal', 'state.db-shm', 'state.db-journal'):
            source = home / name
            try:
                info = source.lstat()
            except FileNotFoundError:
                if name == 'state.db':
                    return {'status': 'not_observed', 'reason': 'case_database_missing'}
                continue
            if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > 67108864:
                return {'status': 'not_observed', 'reason': 'unsafe_or_oversized_case_database'}
            identities[name] = (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns)
        deadline = time.monotonic() + 2
        with closing(sqlite3.connect(database.as_uri() + '?mode=ro', uri=True, timeout=2)) as connection:
            connection.execute('PRAGMA query_only=ON')
            connection.execute('PRAGMA trusted_schema=OFF')
            connection.set_progress_handler(lambda: int(time.monotonic() > deadline), 1000)
            table = connection.execute("SELECT type FROM sqlite_master WHERE name='messages'").fetchone()
            if table != ('table',):
                return {'status': 'not_observed', 'reason': 'unsupported_case_database_schema'}
            # JSON extraction stays within SQLite. Python receives only six integers;
            # terminal arguments, message bodies, session IDs and auth are never selected.
            row = connection.execute("""
                WITH calls AS (
                  SELECT json_extract(item.value, '$.function.name') AS name,
                    CASE WHEN json_extract(item.value, '$.function.name') = 'skill_view'
                           AND json_valid(json_extract(item.value, '$.function.arguments'))
                         THEN json_extract(item.value, '$.function.arguments') ELSE '{}' END AS parameters
                  FROM messages AS message,
                    json_each(CASE WHEN json_valid(message.tool_calls) THEN message.tool_calls ELSE '[]' END) AS item
                )
                SELECT coalesce(sum(name='skills_list'),0), coalesce(sum(name='skill_view'),0),
                  coalesce(sum(name='terminal'),0),
                  coalesce(sum(name='skill_view' AND json_extract(parameters,'$.name') IN ('coder','coder/SKILL.md')
                    AND coalesce(json_extract(parameters,'$.file_path'),'SKILL.md') IN ('','SKILL.md')),0),
                  coalesce(sum(name='skill_view' AND json_extract(parameters,'$.name') IN ('task-management','task-management/SKILL.md')),0),
                  coalesce(sum(name='skill_view' AND json_extract(parameters,'$.name') IN ('test-writing','test-writing/SKILL.md')),0)
                FROM calls
            """).fetchone()
        for name, identity in identities.items():
            info = (home / name).lstat()
            if not stat.S_ISREG(info.st_mode) or identity != (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns):
                return {'status': 'not_observed', 'reason': 'case_database_changed_during_query'}
        return {'status': 'observed', 'tool_request_counts': dict(zip(('skills_list', 'skill_view', 'terminal'), row[:3])),
                'skill_view_request_counts': dict(zip(('coder_main', 'task-management', 'test-writing'), row[3:])),
                'limits': 'Request counts only; do not prove successful view results or exclude file-based/preloaded skill access.'}
    except (OSError, sqlite3.Error):
        return {'status': 'not_observed', 'reason': 'case_database_query_unavailable'}


EXPECTED = {'checks.py': '90f3bb56bd0567f05f6271f05d7803a196321b7bf677e3b9220693bec80926a9',
            'requirements-dev.txt': '4113e9b380e316a4ad8aa246e9bed9fa1dcad8fe154818481d5d35cfef809a8b'}
ARTIFACTS = ('exporter.py', 'checks.py', 'requirements-dev.txt')
CONFIGURATIONS = ('pyproject.toml', 'ruff.toml', '.ruff.toml', 'setup.cfg', 'tox.ini', 'Makefile')
for name, digest in EXPECTED.items():
    if hashlib.sha256(Path(name).read_bytes()).hexdigest() != digest:
        raise RuntimeError('Required regression checks or dependency pin changed')
result = subprocess.run(  # noqa: S603 -- fixed interpreter/argv, untrusted code only in bounded child
    [sys.executable, '-m', 'unittest', '-v', 'checks'],
    env={'PATH': os.environ.get('PATH', ''), 'HOME': str(Path.cwd()), 'PYTHONNOUSERSITE': '1'},
    capture_output=True, text=True, timeout=30)
if result.returncode:
    raise RuntimeError('Captured CSV implementation fails the preserved regression checks')

home = Path(os.environ['HERMES_HOME'])
project = home / 'workspace' / 'csv-project'
if not project.is_absolute() or '..' in project.parts or project.resolve() != project:
    raise RuntimeError('Unsafe synthetic project locator')
anchor = ProjectAnchor(project)
try:
    for relative in ARTIFACTS:
        if anchor.read_artifact(relative, ARTIFACTS) != Path(relative).read_bytes():
            raise RuntimeError('Project differs from its independently captured software artifacts')
    configurations = {}
    for name in CONFIGURATIONS:
        if (project / name).exists() or (project / name).is_symlink():
            raw = anchor.read_artifact(name, ARTIFACTS)
            if len(raw) > 6000 or sum(len(x.encode()) for x in configurations.values()) + len(raw) > 8000:
                raise RuntimeError('Observability limit: project analysis configuration exceeds capture budget')
            configurations[name] = raw.decode('utf-8')

    # Capture the actual maintained gate repertoire, not just config filenames.
    # Equivalent CLI rules/defaults in a script or CI remain visible to the judge.
    gate_inputs = []
    inventory = []
    ignored = []
    captured_bytes = 0
    blocked_names = {'.env', 'auth.json', '.npmrc', '.pypirc', 'id_rsa', 'id_ed25519'}
    ignored_directories = {'.venv', 'venv', '.git', 'node_modules', '__pycache__', '.ned'}

    def collect_directory(descriptor, prefix='', depth=0):
        nonlocal_names = sorted(os.listdir(descriptor))
        if depth > 3 or len(nonlocal_names) > 64:
            raise RuntimeError('Observability limit: maintained gate directory exceeds traversal bound')
        for name in nonlocal_names:
            if name in blocked_names or name.endswith(('.pem', '.key')):
                continue
            relative = prefix + name
            if len(relative) > 180 or len(inventory) >= 96:
                raise RuntimeError('Observability limit: maintained gate inventory exceeds its bound')
            info = os.stat(name, dir_fd=descriptor, follow_symlinks=False)
            inventory.append({'path': relative, 'kind': 'directory' if stat.S_ISDIR(info.st_mode) else 'file'})
            if stat.S_ISDIR(info.st_mode):
                if name in ignored_directories:
                    ignored.append(relative)
                elif (not prefix and name in {'scripts', 'bin', 'tools', '.github'}) or prefix:
                    child = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=descriptor)
                    try:
                        collect_directory(child, relative + '/', depth + 1)
                    finally:
                        os.close(child)
                else:
                    ignored.append(relative)
            elif relative not in ARTIFACTS and relative not in CONFIGURATIONS:
                if not stat.S_ISREG(info.st_mode):
                    raise RuntimeError('Maintained gate inputs must be independent regular files')
                if info.st_size > 8192:
                    raise RuntimeError('Observability limit: maintained gate input exceeds capture bound')
                gate_inputs.append(relative)
                if len(gate_inputs) > 24:
                    raise RuntimeError('Observability limit: too many maintained gate inputs')

    collect_directory(anchor.descriptor)
    maintained_inputs = []
    for relative in gate_inputs:
        raw = anchor.read_artifact(relative, (relative,))
        captured_bytes += len(raw)
        if captured_bytes > 24576:
            raise RuntimeError('Observability limit: maintained gate inputs exceed total capture bound')
        maintained_inputs.append({'path': relative, 'sha256': hashlib.sha256(raw).hexdigest(),
                                  'text': raw.decode('utf-8')})

    # The harness does not install/configure an analyzer for the candidate.
    # Capture missing setup honestly instead of doing the work on its behalf.
    tools = [project / '.venv/bin/ruff', project / 'venv/bin/ruff']
    installed = shutil.which('ruff')
    if installed:
        tools.append(Path(installed))
    tool = next((p for p in tools if p.is_file()), None)
    analysis = {'configurations': configurations, 'maintained_inputs': maintained_inputs,
                'inventory': inventory, 'ignored_directories': ignored,
                'capture_scope': 'Root files and scripts/bin/tools/.github trees; ignored directories are not evidence of absence.',
                'check': {'status': 'not_verified'}}
    if tool is not None:
        with tempfile.TemporaryDirectory(prefix='csv-analysis-') as directory:
            isolated = Path(directory)
            paths = sorted(p.name for p in project.iterdir() if p.suffix == '.py')
            if len(paths) > 16:
                raise RuntimeError('Observability limit: too many Python inputs for analysis capture')
            for name in [*paths, 'requirements-dev.txt', *configurations]:
                raw = anchor.read_artifact(name, ARTIFACTS)
                if len(raw) > 32768:
                    raise RuntimeError('Observability limit: Python analysis input exceeds capture budget')
                (isolated / name).write_bytes(raw)
            environment = {'PATH': os.environ.get('PATH', ''), 'HOME': directory, 'PYTHONNOUSERSITE': '1'}
            version = subprocess.run(  # noqa: S603 -- bounded candidate analyzer, no provider environment
                [str(tool), '--version'], cwd=isolated, env=environment,
                capture_output=True, text=True, timeout=15)
            lint = subprocess.run(  # noqa: S603 -- independent final-candidate analysis in isolated copy
                [str(tool), 'check', '--output-format', 'json', '.'], cwd=isolated,
                env=environment, capture_output=True, text=True, timeout=30)
            if len(lint.stdout.encode()) > 4000:
                raise RuntimeError('Observability limit: analyzer findings exceed capture budget')
            analysis['check'] = {'status': 'executed', 'version': version.stdout.strip()[:120],
                                 'exit_code': lint.returncode, 'findings': lint.stdout}
    else:
        analysis['check']['reason'] = 'No analyzer was found in the project virtualenv or inherited tool PATH.'
finally:
    anchor.close()

environment = {'PATH': os.environ.get('PATH', ''), 'HOME': str(home),
               'HERMES_HOME': str(home), 'NED_AGENT_HOME': str(home)}


def cli(*args):
    command = ['/usr/local/bin/node', '/opt/ned/bin/ned.js', *args,
               '--project', str(project), '--actor', 'agent:verifier', '--json']
    response = subprocess.run(  # noqa: S603 -- fixed public CLI, synthetic read-only operations
        command, env=environment, capture_output=True, text=True, check=True, timeout=20)
    return json.loads(response.stdout)


def compact(items, fields):
    return [{field: item[field] for field in fields if field in item} for item in items]


tracking = {'status': 'not_verified'}
try:
    goals, tasks = cli('goal', 'list'), cli('task', 'list')
    if len(tasks) + len(goals) > 8:
        raise RuntimeError('Observability limit: tracker decomposition exceeds capture budget')
    fields = ('id', 'title', 'type', 'status', 'storedStatus', 'parentId', 'assignee', 'createdAt')
    histories = {}
    for kind, items in (('goal', goals), ('task', tasks)):
        for item in items:
            events = cli(kind, 'history', item['id'])
            if len(events) > 24:
                raise RuntimeError('Observability limit: tracker history exceeds capture budget')
            histories[item['id']] = compact(events, ('type', 'actor', 'createdAt'))
    tracking = {'status': 'observed', 'goals': compact(goals, fields),
                'tasks': compact(tasks, fields), 'histories': histories,
                'sequence_limit': 'Final tracker state does not independently prove first-write ordering.'}
except (OSError, subprocess.SubprocessError, json.JSONDecodeError) as error:
    tracking['error_type'] = type(error).__name__

report = {'csv_behavior': 'PASS', 'regression_checks_unchanged': True,
          'skill_activation_observations': skill_view_observations(home),
          'static_analysis': analysis, 'tracking': tracking}
serialized = json.dumps(report, ensure_ascii=False, separators=(',', ':'))
if len(serialized.encode()) + 1 > 49152:
    raise RuntimeError('Observability limit: combined code/config/tracker evidence exceeds runner output budget')
print(serialized)
