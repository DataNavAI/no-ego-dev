"""Local worker/transport engine coverage with synthetic credentials, never skill acceptance."""
import base64
from copy import deepcopy
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import zlib

import pytest

from eval_runner import artifacts, host


def summary():
    return {'schema': 1, 'run_id': 'suite-' + 'a'*32, 'commit': 'b'*40, 'dirty': False,
            'started_at': '2026-01-01T01:00:00+00:00', 'finished_at': '2026-01-01T01:01:00+00:00',
            'provider': 'openai-codex', 'model': 'synthetic-model', 'status': 'passed',
            'evaluations': [{'package': 'skills/synthetic/evaldata/flow/EVAL.yaml', 'package_sha256': 'c'*64,
                             'status': 'passed', 'exit_code': 0, 'elapsed_seconds': 1, 'cleanup_verified': True}]}


@pytest.fixture
def config(tmp_path, monkeypatch):
    monkeypatch.setattr(host, 'VOLUME', tmp_path)
    monkeypatch.setattr(host, 'require_volume', lambda: None)
    monkeypatch.setattr(host, 'log_directory', lambda: tmp_path/'launchd-logs', raising=False)
    state = tmp_path / 'state'
    state.mkdir(mode=0o700)
    home = tmp_path / 'auth'
    home.mkdir(mode=0o700)
    checkout = tmp_path / 'worktrees/daily/source'
    return {'owner': host.OWNER, 'repository': host.REPO, 'state_root': str(state),
            'checkout': str(checkout), 'source_repo': str(tmp_path / 'source'),
            'auth_home': str(home), 'python': sys.executable, 'hermes': '/synthetic/hermes',
            'github_login': 'synthetic-user', 'docker_context': 'synthetic-local',
            'model': 'synthetic-model', 'checkout_owner': host.OWNER + ':' + 'd'*32}


def token(expiry, subject='synthetic-account'):
    payload = base64.urlsafe_b64encode(json.dumps({'exp': expiry, 'sub': subject}).encode()).decode().rstrip('=')
    return 'header.' + payload + '.synthetic-signature'


def auth(config, expiry=None, subject='synthetic-account'):
    access = token(expiry if expiry is not None else time.time()+86400, subject)
    filename = Path(config['auth_home']) / 'auth.json'
    host.private_json(filename, {'credential_pool': {'openai-codex': [{'access_token': access, 'refresh_token': 'never-export-refresh'}]},
                                 'providers': {'unrelated': {'api_key': 'never-export-unrelated'}}})
    return filename


def test_public_metadata_roundtrip_is_private_and_contains_only_allowed_fields(tmp_path):
    data = summary()
    assert artifacts.unpack_summary(artifacts.pack_summary(data), data['run_id']) == data
    artifacts.write_reports(data, tmp_path / 'results')
    assert json.loads((tmp_path/'results/summary.json').read_text()) == data
    assert (tmp_path/'results/summary.json').stat().st_mode & 0o077 == 0
    hostile = deepcopy(data)
    hostile['evaluations'][0]['package'] = '<script>synthetic()</script>'
    assert '<script>' not in artifacts.render_summary(hostile)
    assert '&lt;script&gt;' in artifacts.render_summary(hostile)


@pytest.mark.parametrize('mutation', [
    lambda d: d.update({'credential': 'never-upload'}),
    lambda d: d.update(model='sk-proj-'+'x'*30),
    lambda d: d['evaluations'][0].update(output='never-upload'),
    lambda d: d['evaluations'][0].update(package='skills/synthetic/../../auth.json'),
    lambda d: d['evaluations'][0].update(token_counts={'unexpected': 'never-upload'}),
    lambda d: d['evaluations'][0].update(elapsed_seconds=float('nan')),
    lambda d: d['evaluations'][0].update(status='not_run', exit_code=None),
    lambda d: d.update(evaluations=[]),
])
def test_secret_unknown_path_and_false_pass_metadata_rejected_before_transport(mutation):
    data = summary()
    mutation(data)
    with pytest.raises(ValueError):
        artifacts.pack_summary(data)


def test_bounded_decode_rejects_identity_mismatch_oversize_and_compression_bomb():
    data = summary()
    with pytest.raises(ValueError):
        artifacts.unpack_summary(artifacts.pack_summary(data), 'suite-'+'f'*32)
    with pytest.raises(ValueError):
        artifacts.unpack_summary('x'*(artifacts.MAX_BUNDLE+1), data['run_id'])
    bomb = base64.b64encode(zlib.compress(b'x'*(artifacts.MAX_BYTES+1))).decode()
    with pytest.raises(ValueError):
        artifacts.unpack_summary(bomb, data['run_id'])


def test_fresh_auth_exports_only_selected_access_and_cleans_temporary_file(config):
    source = auth(config)
    before = source.read_bytes()
    def forbidden(*_, **__):
        pytest.fail('Fresh credentials must not trigger refresh')
    with host.access_credential(config, forbidden) as filename:
        exported = json.loads(filename.read_text())
        assert set(exported['providers']) == {'openai-codex'}
        assert set(exported['providers']['openai-codex']['tokens']) == {'access_token'}
        assert 'never-export' not in filename.read_text()
        assert filename.stat().st_mode & 0o077 == 0
        temporary = filename
    assert not temporary.exists() and source.read_bytes() == before


def test_expiring_auth_uses_official_client_with_bound_home_and_preserves_account(config):
    auth(config, time.time()+30)
    calls = []
    def refresh(argv, **options):
        calls.append(argv)
        assert options['env']['HERMES_HOME'] == config['auth_home']
        auth(config)
        return ''
    with host.access_credential(config, refresh) as filename:
        assert filename.is_file()
    assert calls == [[config['hermes'], 'auth', 'refresh', 'openai-codex']]
    auth(config, time.time()+30)
    def wrong_account(*_, **__):
        auth(config, subject='different-account')
    with pytest.raises(ValueError, match='preserve'):
        with host.access_credential(config, wrong_account):
            pytest.fail('Changed account must never be exported')


def test_ambiguous_public_and_symlink_auth_fail_without_provider_commands(config):
    filename = auth(config)
    data = json.loads(filename.read_text())
    data['credential_pool']['openai-codex'] *= 2
    host.private_json(filename, data)
    with pytest.raises(ValueError, match='Ambiguous'):
        host._selected_token(config['auth_home'])
    auth(config)
    filename.chmod(0o644)
    with pytest.raises(ValueError, match='Private'):
        host._selected_token(config['auth_home'])
    filename.chmod(0o600)
    saved = filename.with_suffix('.saved')
    filename.rename(saved)
    filename.symlink_to(saved)
    with pytest.raises(ValueError, match='Private'):
        host._selected_token(config['auth_home'])


class GitHub:
    def __init__(self, data, *, existing=False, uncertain=False, artifact=True):
        self.data, self.exists, self.uncertain, self.artifact = data, existing, uncertain, artifact
        self.dispatches = 0
        self.row = {'databaseId': 123, 'displayTitle': 'NED eval results '+data['run_id'],
                    'status': 'completed', 'conclusion': 'success' if data['status']=='passed' else 'failure',
                    'url': 'https://github.com/DataNavAI/no-ego-dev/actions/runs/123'}
    def __call__(self, argv, **options):
        if argv[:3] == ['gh', 'api', 'user']:
            return 'synthetic-user'
        if argv[:3] == ['gh', 'repo', 'view']:
            return json.dumps({'nameWithOwner': host.REPO})
        if argv[:3] == ['gh', 'workflow', 'run']:
            self.dispatches += 1
            payload = json.loads(options['input'])
            assert artifacts.unpack_summary(payload['result_bundle'], payload['run_id']) == self.data
            if self.uncertain:
                raise RuntimeError('never-publish-private-command-output')
            self.exists = True
            return ''
        if argv[:3] == ['gh', 'run', 'list']:
            return json.dumps([self.row] if self.exists else [])
        if argv[:3] == ['gh', 'run', 'view']:
            return json.dumps(self.row)
        if argv[:2] == ['gh', 'api']:
            return json.dumps({'artifacts': [{'id': 456, 'name': 'ned-evals-'+self.data['run_id'],
                                              'expired': False, 'size_in_bytes': 100}] if self.artifact else []})
        raise AssertionError('Unexpected boundary command')


def result_file(config, data):
    filename = Path(config['state_root']) / 'runs/owned/summary.json'
    host.private_json(filename, data)
    return filename


def test_upload_readback_is_idempotent_and_does_not_hide_model_failures(config):
    data = summary()
    data['status'] = 'failed'
    data['evaluations'][0].update(status='failed', exit_code=2)
    filename = result_file(config, data)
    github = GitHub(data)
    receipt = host.upload_summary(config, filename, call=github, pause=lambda _: None)
    assert receipt['status'] == 'stored' and receipt['artifact_id'] == 456
    assert receipt['conclusion'] == 'failure' and github.dispatches == 1
    second = host.upload_summary(config, filename, call=github, pause=lambda _: None)
    assert second['status'] == 'stored' and github.dispatches == 1
    assert json.loads(filename.read_text())['status'] == 'failed'


def test_uncertain_dispatch_inspects_existing_state_before_retry(config):
    data = summary()
    filename = result_file(config, data)
    github = GitHub(data, uncertain=True)
    with pytest.raises(RuntimeError, match='unconfirmed'):
        host.upload_summary(config, filename, call=github)
    with pytest.raises(RuntimeError, match='uncertain'):
        host.upload_summary(config, filename, call=github)
    assert github.dispatches == 1
    github.exists = True
    receipt = host.upload_summary(config, filename, call=github, pause=lambda _: None)
    assert receipt['status'] == 'stored' and github.dispatches == 1


def test_missing_artifact_retains_outbox_and_wrong_identity_or_private_input_never_dispatch(config):
    data = summary()
    filename = result_file(config, data)
    github = GitHub(data, existing=True, artifact=False)
    with pytest.raises(RuntimeError, match='without the expected artifact'):
        host.upload_summary(config, filename, call=github)
    assert filename.exists() and github.dispatches == 0
    def wrong(*_, **__):
        return 'wrong-user'
    with pytest.raises(RuntimeError, match='Wrong GitHub'):
        host.upload_summary(config, filename, call=wrong)
    private = deepcopy(data)
    private['auth'] = 'never-publish'
    host.private_json(filename, private)
    def forbidden(*_, **__):
        pytest.fail('Invalid metadata must not reach GitHub')
    with pytest.raises(ValueError):
        host.upload_summary(config, filename, call=forbidden)


def test_missing_volume_or_foreign_checkout_cannot_update_source(config, monkeypatch, tmp_path):
    monkeypatch.setattr(host, 'require_volume', lambda: (_ for _ in ()).throw(RuntimeError('missing volume')))
    with pytest.raises(RuntimeError, match='missing volume'):
        host.prepare_checkout(config)
    assert not Path(config['checkout']).exists()
    monkeypatch.setattr(host, 'require_volume', lambda: None)
    checkout = Path(config['checkout'])
    checkout.mkdir(parents=True)
    gitdir = tmp_path / 'gitdir'
    gitdir.mkdir()
    calls = []
    def call(argv, **_):
        calls.append(list(map(str, argv)))
        if argv[-3:] == ['remote', 'get-url', 'origin']:
            return 'https://github.com/DataNavAI/no-ego-dev.git'
        if argv[-2:] == ['rev-parse', 'origin/main']:
            return 'b'*40
        if argv[-1] == '--show-toplevel':
            return str(checkout)
        if argv[-1] == '--git-common-dir':
            return 'same-common-dir'
        if argv[-1] == '--absolute-git-dir':
            return str(gitdir)
        return ''
    with pytest.raises(ValueError, match='ownership lock'):
        host.prepare_checkout(config, call)
    assert not any('checkout' in argv for argv in calls)
    (gitdir/'locked').write_text(config['checkout_owner'])
    assert host.prepare_checkout(config, call) == 'b'*40
    assert any(argv[-3:]==['checkout','--detach','b'*40] for argv in calls)


def test_owned_lock_excludes_second_process_and_releases_without_stale_pid_recovery(config):
    state = Path(config['state_root'])
    script = "from eval_runner.host import owned_lock\nimport sys\ntry:\n with owned_lock(sys.argv[1]): pass\nexcept BlockingIOError: raise SystemExit(75)\n"
    with host.owned_lock(state):
        result = subprocess.run([sys.executable, '-c', script, str(state)], capture_output=True, timeout=10, check=False)  # noqa: S603 -- synthetic child lock fixture
        assert result.returncode == 75
    result = subprocess.run([sys.executable, '-c', script, str(state)], capture_output=True, timeout=10, check=False)  # noqa: S603 -- synthetic child lock fixture
    assert result.returncode == 0


def test_scheduler_ownership_rejects_foreign_plist_and_uninstall_preserves_state(config, monkeypatch, tmp_path):
    filename = Path(config['state_root'])/'config.json'
    host.private_json(filename, config)
    assert host.load_config(filename) == config
    target = tmp_path/'agent.plist'
    monkeypatch.setattr(host, 'plist_path', lambda: target)
    import plistlib
    target.write_bytes(plistlib.dumps(host.expected_plist(config, filename)))
    target.chmod(0o600)
    calls = []
    def call(argv, **_):
        calls.append(argv)
        return 'path = '+str(target)
    assert host.uninstall(config, filename, call)['installed'] is False
    assert not target.exists() and filename.exists()
    assert calls[-1][:2] == ['launchctl', 'bootout']
    foreign = host.expected_plist(config, filename)
    foreign['ProgramArguments'] = ['/foreign/program']
    target.write_bytes(plistlib.dumps(foreign))
    target.chmod(0o600)
    before = len(calls)
    with pytest.raises(ValueError, match='Foreign'):
        host.uninstall(config, filename, call)
    assert target.exists() and len(calls) == before


def test_model_timeout_terminates_owned_child_gracefully(tmp_path, monkeypatch):
    ready, stopped = tmp_path/'ready', tmp_path/'stopped'
    script = tmp_path/'worker.py'
    script.write_text("import signal,time\nfrom pathlib import Path\n"
                      f"def stop(*_):\n Path({str(stopped)!r}).write_text('stopped')\n raise SystemExit(0)\n"
                      "signal.signal(signal.SIGTERM,stop)\n"
                      f"Path({str(ready)!r}).write_text('ready')\nwhile True: time.sleep(1)\n")
    original = subprocess.Popen
    children = []
    def launch(*args, **kwargs):
        child = original(*args, **kwargs)
        children.append(child)
        deadline = time.monotonic()+10
        while not ready.exists():
            if child.poll() is not None or time.monotonic()>deadline:
                child.kill()
                child.wait()
                raise RuntimeError('Synthetic worker did not become ready')
            time.sleep(0.01)
        return child
    monkeypatch.setattr(host.subprocess, 'Popen', launch)
    with pytest.raises(subprocess.TimeoutExpired):
        host.model_process([sys.executable, str(script)], cwd=tmp_path, env=os.environ.copy(), timeout=0.01)
    assert stopped.read_text() == 'stopped' and children[0].returncode == 0


@pytest.mark.parametrize('changed,model_code,upload_failed', [(False, 2, False), (True, 0, False), (False, 0, True)])
def test_daily_worker_freezes_source_uploads_failures_and_never_replays_models(config, monkeypatch, changed, model_code, upload_failed):
    auth(config)
    checkout = Path(config['checkout'])
    checkout.mkdir(parents=True)
    monkeypatch.setattr(host, 'require_volume', lambda: None)
    monkeypatch.setattr(host, 'prepare_checkout', lambda *_: 'b'*40)
    calls = []
    uploaded = []
    def call(argv, **_):
        if argv[:3] == ['gh','api','user']:
            return config['github_login']
        if argv[:3] == ['gh','repo','view']:
            return json.dumps({'nameWithOwner':host.REPO})
        if argv[:3] == ['docker','context','inspect']:
            return json.dumps('unix:///synthetic/docker.sock')
        if argv[-1] == '--porcelain':
            return ' M source' if changed else ''
        return 'b'*40
    def execute(argv, **_):
        calls.append(argv)
        assert argv[:4] == ['npm', 'run', 'eval', '--']
        credential = Path(argv[argv.index('--credential-file')+1])
        assert 'never-export' not in credential.read_text()
        data = summary()
        if model_code:
            data['status']='failed'
            data['evaluations'][0].update(status='failed',exit_code=model_code)
        output = Path(argv[argv.index('--output-root')+1]) / data['run_id'] / 'summary.json'
        host.private_json(output, data)
        return model_code
    def upload(_config, filename, **_):
        uploaded.append(json.loads(filename.read_text()))
        if upload_failed:
            raise RuntimeError('synthetic unavailable GitHub')
        return {'status':'stored'}
    monkeypatch.setattr(host,'upload_summary',upload)
    code,status=host.run_daily(config,call=call,execute=execute)
    assert len(calls)==len(uploaded)==1
    assert not Path(calls[0][calls[0].index('--credential-file')+1]).exists()
    if changed:
        assert code==3 and uploaded[0]['dirty'] and uploaded[0]['status']=='infrastructure_failed'
    elif upload_failed:
        assert code==3 and status['upload']['outbox_retained']
    else:
        assert code==2 and status['upload']['status']=='stored' and uploaded[0]['status']=='failed'


def test_daily_worker_does_not_repeat_execution_exception_or_borrow_auth_for_remote_docker(config,monkeypatch):
    auth(config)
    Path(config['checkout']).mkdir(parents=True)
    monkeypatch.setattr(host,'require_volume',lambda:None)
    monkeypatch.setattr(host,'prepare_checkout',lambda *_:'b'*40)
    def call(argv,**_):
        if argv[:3]==['gh','api','user']:
            return config['github_login']
        if argv[:3]==['gh','repo','view']:
            return json.dumps({'nameWithOwner':host.REPO})
        if argv[:3]==['docker','context','inspect']:
            return json.dumps('ssh://unrelated-host')
        return 'b'*40 if argv[-1]=='HEAD' else ''
    attempts=[]
    def execute(argv,**_):
        attempts.append(argv)
        assert '--credential-file' not in argv
        raise ValueError('synthetic child error')
    code, status = host.run_daily(config,call=call,execute=execute)
    assert code == 3 and status['worker_failure']
    assert len(attempts)==1
    assert json.loads((Path(config['state_root'])/'status.json').read_text())['status']=='infrastructure_failed'


def test_auth_interruption_never_starts_even_an_unauthenticated_child(config,monkeypatch):
    from contextlib import contextmanager
    monkeypatch.setattr(host,'require_volume',lambda:None)
    monkeypatch.setattr(host,'prepare_checkout',lambda *_:'b'*40)
    Path(config['checkout']).mkdir(parents=True)
    def call(argv,**_):
        if argv[:3]==['gh','api','user']:
            return config['github_login']
        if argv[:3]==['gh','repo','view']:
            return json.dumps({'nameWithOwner':host.REPO})
        return json.dumps('unix:///synthetic/docker.sock')
    @contextmanager
    def interrupted(*_):
        raise InterruptedError
        yield  # pragma: no cover -- contextmanager shape; never reached
    monkeypatch.setattr(host,'access_credential',interrupted)
    def forbidden(*_,**__):
        pytest.fail('Interrupted auth must not launch another process')
    code,status=host.run_daily(config,call=call,execute=forbidden)
    assert code==130 and status['status']=='interrupted'


def test_install_repeats_only_owned_registration_without_taking_existing_destinations(config,monkeypatch,tmp_path):
    import argparse
    monkeypatch.setattr(host,'require_volume',lambda:None)
    state=Path(config['state_root'])
    target=tmp_path/'agents/owned.plist'
    monkeypatch.setattr(host,'plist_path',lambda:target)
    calls=[]
    registered=False
    def call(argv,**_):
        nonlocal registered
        calls.append(list(map(str,argv)))
        if argv[:3]==['gh','api','user']:
            return config['github_login']
        if argv[:3]==['gh','repo','view']:
            return json.dumps({'nameWithOwner':host.REPO})
        if argv[:2]==['launchctl','bootstrap']:
            registered=True
        if argv[:2]==['launchctl','print']:
            if not registered:
                raise RuntimeError('not loaded')
            return 'path = '+str(target)
        return ''
    def prepare(owned,_call):
        checkout=Path(owned['checkout'])
        checkout.mkdir(parents=True,exist_ok=True)
        return 'b'*40
    monkeypatch.setattr(host,'prepare_checkout',prepare)
    args=argparse.Namespace(state_root=state,checkout=Path(config['checkout']),source_repo=Path(config['source_repo']),
                            auth_home=Path(config['auth_home']),hermes=config['hermes'],github_login=config['github_login'],
                            context=config['docker_context'],model=config['model'])
    result=host.install(args,call)
    assert result['installed'] and result['schedule']=='00:00 host local time'
    assert host.install(args,call)['installed']
    assert sum(argv[:2]==['launchctl','bootstrap'] for argv in calls)==1
    assert target.exists()
    import plistlib
    job=plistlib.loads(target.read_bytes())
    assert job['StartCalendarInterval']=={'Hour':0,'Minute':0}
    for key in ('StandardOutPath','StandardErrorPath'):
        filename=Path(job[key])
        assert filename.parent==tmp_path/'launchd-logs'
        assert filename.is_file() and filename.stat().st_mode & 0o077 == 0
        filename.write_text('preserve previous diagnostics')
    assert host.install(args,call)['installed']
    assert all(Path(job[key]).read_text()=='preserve previous diagnostics' for key in ('StandardOutPath','StandardErrorPath'))
    # A foreign loaded path with a matching prefix must never pass ownership validation.
    assert not host.registered_here('path = '+str(target)+'.foreign',target)


def test_lost_required_volume_prevents_replacement_mount_directory_writes(tmp_path,monkeypatch):
    from eval_runner.suite import persist
    absent=tmp_path/'unmounted'
    monkeypatch.setenv('NED_EVAL_REQUIRED_VOLUME',str(absent))
    with pytest.raises(RuntimeError,match='no fallback'):
        persist(summary(), absent/'results')
    assert not absent.exists()


def test_install_rejects_repository_state_before_creating_any_files(config,monkeypatch,tmp_path):
    import argparse
    source=tmp_path/'source'
    source.mkdir()
    state=source/'runtime-state'
    target=tmp_path/'agent.plist'
    monkeypatch.setattr(host,'plist_path',lambda:target)
    args=argparse.Namespace(state_root=state,checkout=Path(config['checkout']),source_repo=source,
                            auth_home=Path(config['auth_home']),hermes=config['hermes'],github_login=config['github_login'],
                            context=config['docker_context'],model=config['model'])
    def forbidden(*_,**__):
        pytest.fail('Invalid state path must fail before external commands')
    with pytest.raises(ValueError,match='outside repositories'):
        host.install(args,forbidden)
    assert not state.exists() and not target.exists()


def test_volume_loss_after_source_sync_never_creates_run_directories(config,monkeypatch):
    state=Path(config['state_root'])
    def gone():
        raise RuntimeError('synthetic external volume unavailable')
    def prepare(*_):
        monkeypatch.setattr(host,'require_volume',gone)
        return 'b'*40
    monkeypatch.setattr(host,'prepare_checkout',prepare)
    def call(argv,**_):
        if argv[:3]==['gh','api','user']:
            return config['github_login']
        return json.dumps({'nameWithOwner':host.REPO})
    with pytest.raises(RuntimeError,match='volume unavailable'):
        host.run_daily(config,call=call)
    assert not (state/'runs').exists()


def test_installer_cannot_change_source_while_daily_worker_holds_lock(config,monkeypatch,tmp_path):
    import argparse
    state=Path(config['state_root'])
    config['python']=str(state/'venv/bin/python')
    host.private_json(state/'config.json',config)
    monkeypatch.setattr(host,'plist_path',lambda:tmp_path/'agent.plist')
    args=argparse.Namespace(state_root=state,checkout=config['checkout'],source_repo=config['source_repo'],
                            auth_home=config['auth_home'],hermes=config['hermes'],github_login=config['github_login'],
                            context=config['docker_context'],model=config['model'])
    def forbidden(*_,**__):
        pytest.fail('Busy worker must block all installation subprocesses')
    with host.owned_lock(state), pytest.raises(BlockingIOError):
        host.install(args,forbidden)
    assert not Path(config['checkout']).exists()
    assert not (state/'venv').exists()


def test_launchd_log_symlink_rejects_foreign_file_without_truncation(config,tmp_path):
    directory=host.log_directory()
    directory.mkdir()
    foreign=tmp_path/'foreign-log'
    foreign.write_text('retain existing user data')
    host.launchd_log_paths(config)[0].symlink_to(foreign)
    with pytest.raises(ValueError,match='Private current-user regular file required'):
        host.prepare_launchd_logs(config)
    assert foreign.read_text()=='retain existing user data'
    assert not host.launchd_log_paths(config)[1].exists()


def test_daily_owned_process_allows_suite_deadline_and_cleanup_margin(tmp_path, monkeypatch):
    observed = []
    class Worker:
        returncode = 0
        def communicate(self, *, timeout):
            observed.append(timeout)
            return '', ''
    monkeypatch.setattr(host.subprocess, 'Popen', lambda *_args, **_kwargs: Worker())
    assert host.model_process(['synthetic-worker'], cwd=tmp_path, env={}) == 0
    assert observed == [30000]  # Eight-hour suite plus twenty minutes for wrappers/cleanup.
