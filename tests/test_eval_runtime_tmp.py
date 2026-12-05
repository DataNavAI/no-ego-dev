"""Credential-free runtime temp isolation with real subprocess and socket operations."""
import hashlib
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys
import uuid

import pytest
import yaml

import eval_runner.core as core


def command(argv):
    return subprocess.list2cmdline(argv) if os.name == 'nt' else shlex.join(argv)


def fixture(tmp_path, monkeypatch, *, failure='none', replace=False):
    foreign = tmp_path / 'host-profile' / ('long-temp-' + 'x' * 90)
    foreign.mkdir(parents=True)
    (foreign / 'keep').write_text('foreign data')
    for name in ('TMPDIR', 'TMP', 'TEMP'):
        monkeypatch.setenv(name, str(foreign))
    private = json.dumps({'access': 'SYNTHETIC_CASE_PROVIDER_VALUE'}).encode()

    def copy(profile, *args, **kwargs):
        (profile / 'auth.json').write_bytes(private)
    monkeypatch.setattr(core, '_copy_runtime_credentials', copy)
    monkeypatch.setattr(core, '_overlay_runtime_model_selection', lambda *_: None)
    report = tmp_path / 'environment.json'
    adapter = tmp_path / 'adapter.py'
    adapter.write_text(
        'import hashlib,json,os,socket,sys\nfrom pathlib import Path\n'
        "if 'Return only JSON' in sys.argv[-1]:\n"
        " print(json.dumps({'passed': True, 'failure_reasons': []})); raise SystemExit(0)\n"
        "home=Path(os.environ['HERMES_HOME']); scratch=Path(os.environ['TMPDIR'])\n"
        "data={'home':os.environ['HOME'],'profile':str(home),'scratch':str(scratch),"
        "'temp_values':[os.environ.get(n) for n in ('TMPDIR','TMP','TEMP')],"
        "'browser_runtime':os.environ.get('BH_RUNTIME_DIR'),'shared':os.environ.get('BH_RUNTIME_DIR_SHARED'),"
        "'mode':scratch.stat().st_mode & 0o777,'storage_device':scratch.stat().st_dev,"
        "'private_data_sha256':hashlib.sha256((home/'auth.json').read_bytes()).hexdigest()}\n"
        f"Path({str(report)!r}).write_text(json.dumps(data))\n"
        "if os.name=='nt':\n s=socket.socket(); s.bind(('127.0.0.1',0))\n"
        "else:\n s=socket.socket(socket.AF_UNIX); s.bind(str(scratch/('hermes_rpc_'+'a'*32+'.sock')))\n"
        "s.close()\n"
        + ("scratch.rename(str(scratch)+'.moved'); scratch.mkdir(); (scratch/'foreign').write_text('preserve replacement')\n" if replace else '')
        + f"print('safe runtime report'); raise SystemExit({7 if failure == 'agent' else 0})\n"
    )
    recorder = tmp_path / 'recorder.py'
    recorder.write_text(
        'import json,os,sys\nfrom pathlib import Path\n'
        "p=Path(os.environ['TMPDIR']); Path(sys.argv[1]).write_text(json.dumps({'scratch':str(p),'exists':p.is_dir()}))\n"
        'raise SystemExit(int(sys.argv[2]))\n'
    )
    setup, teardown = tmp_path / 'setup.json', tmp_path / 'teardown.json'
    definition = {'prompt': 'Exercise the isolated runtime.', 'expectations': ['The synthetic operation finishes.'],
                  'setupCommands': [command([sys.executable, str(recorder), str(setup), '0'])],
                  'teardownCommands': [command([sys.executable, str(recorder), str(teardown), '5' if failure == 'teardown' else '0'])]}
    path = tmp_path / 'EVAL.yaml'
    path.write_text(yaml.safe_dump(definition))
    return path, command([sys.executable, str(adapter)]), report, setup, teardown, foreign, private


@pytest.mark.parametrize('failure', ['none', 'agent', 'teardown'])
def test_case_temp_is_private_socket_safe_and_removed_after_teardown(tmp_path, monkeypatch, failure):
    path, adapter, report, setup, teardown, foreign, private = fixture(tmp_path, monkeypatch, failure=failure)
    result = core.run_eval(path, output_root=tmp_path / 'runs', hermes_command=adapter)
    assert result.passed is (failure == 'none'), result.failure_reasons
    if failure == 'agent':
        assert any('exit code 7' in reason for reason in result.failure_reasons)
    if failure == 'teardown':
        assert any('teardown failed' in reason for reason in result.failure_reasons)
    data = json.loads(report.read_text())
    scratch = Path(data['scratch'])
    assert scratch != foreign and foreign not in scratch.parents
    assert data['temp_values'] == [str(scratch)] * 3
    assert data['browser_runtime'] == str(scratch) and data['shared'] == '1'
    assert data['home'] == data['profile'] == str(Path(result.run_dir) / 'profile')
    assert data['private_data_sha256'] == hashlib.sha256(private).hexdigest()
    assert (Path(data['profile']) / 'auth.json').read_bytes() == private
    if os.name != 'nt':
        assert len(os.fsencode(scratch)) <= 30 and data['mode'] == 0o700
    assert data['storage_device'] == Path(result.run_dir).stat().st_dev
    assert json.loads(setup.read_text()) == {'scratch': str(scratch), 'exists': True}
    assert json.loads(teardown.read_text()) == {'scratch': str(scratch), 'exists': True}
    assert not scratch.exists()
    assert (foreign / 'keep').read_text() == 'foreign data'


def test_no_supported_temp_root_fails_before_any_case_command(tmp_path, monkeypatch):
    path, adapter, report, setup, teardown, foreign, _ = fixture(tmp_path, monkeypatch)
    monkeypatch.setattr(core, '_runtime_tmp_roots', lambda _: ())
    result = core.run_eval(path, output_root=tmp_path / 'runs', hermes_command=adapter)
    assert not result.passed and result.infrastructure_failure
    assert any('temporary directory unavailable' in reason for reason in result.failure_reasons)
    assert not report.exists() and not setup.exists() and not teardown.exists()
    assert (foreign / 'keep').read_text() == 'foreign data'


def test_replaced_temp_root_is_not_deleted_as_if_it_were_owned(tmp_path, monkeypatch):
    path, adapter, report, _, _, foreign, _ = fixture(tmp_path, monkeypatch, replace=True)
    try:
        result = core.run_eval(path, output_root=tmp_path / 'runs', hermes_command=adapter)
        data = json.loads(report.read_text())
        assert not result.passed and result.infrastructure_failure
        assert any('temporary cleanup failed' in reason for reason in result.failure_reasons)
        assert (Path(data['scratch']) / 'foreign').read_text() == 'preserve replacement'
        assert (foreign / 'keep').read_text() == 'foreign data'
    finally:
        if report.exists():
            scratch = Path(json.loads(report.read_text())['scratch'])
            for owned in (scratch, Path(str(scratch) + '.moved')):
                if owned.exists():
                    shutil.rmtree(owned)


def test_concurrent_case_temp_roots_do_not_share_browser_state(tmp_path):
    profile = tmp_path / 'profile'
    profile.mkdir()
    first = core._CaseRuntimeTemp(profile)
    second = core._CaseRuntimeTemp(profile)
    try:
        assert first.path != second.path
        (first.path / 'browser-state').write_text('first case only')
        assert not (second.path / 'browser-state').exists()
        first_path, second_path = first.path, second.path
        first.close()
        assert not first_path.exists() and second_path.is_dir()
    finally:
        first.close()
        second.close()
    assert not second_path.exists()


def test_symlink_allocation_parent_is_rejected_without_modifying_target(tmp_path, monkeypatch):
    profile = tmp_path / 'profile'
    profile.mkdir()
    target = tmp_path / 'foreign'
    target.mkdir()
    (target / 'keep').write_text('preserve')
    link = tmp_path / 'linked-parent'
    try:
        link.symlink_to(target, target_is_directory=True)
    except OSError:
        # Some Windows hosts prohibit creating symlinks. The same fail-closed
        # non-directory allocation behavior remains executable on that host.
        link.write_text('not a directory')
    monkeypatch.setattr(core, '_runtime_tmp_roots', lambda _: (link,))
    with pytest.raises(core._RuntimeTempUnavailable):
        core._CaseRuntimeTemp(profile)
    assert sorted(p.name for p in target.iterdir()) == ['keep']
    assert (target / 'keep').read_text() == 'preserve'


def test_protected_longer_ancestor_supports_socket_safe_private_child(tmp_path, monkeypatch):
    profile = tmp_path / 'profile'
    profile.mkdir()
    probe = core._CaseRuntimeTemp(profile)
    base = probe.path.parent
    probe.close()
    created = False
    root = base
    if os.name != 'nt' and len(os.fsencode(base)) < 20:
        # Exercise an actual protected ancestor long enough that the old
        # allocation failed, independent of the generated child basename.
        count = 20 - len(os.fsencode(base)) - 1
        for _ in range(10):
            root = base / uuid.uuid4().hex[:count]
            try:
                root.mkdir(mode=0o700)
                created = True
                break
            except FileExistsError:
                pass
        assert created
    try:
        monkeypatch.setattr(core, '_runtime_tmp_roots', lambda _: (root,))
        owned = core._CaseRuntimeTemp(profile)
        try:
            assert owned.path.parent == root
            assert owned.path.stat().st_dev == profile.stat().st_dev
            if os.name != 'nt':
                assert len(os.fsencode(root)) >= 20
                assert len(os.fsencode(owned.path)) <= 30
                assert owned.path.stat().st_mode & 0o777 == 0o700
        finally:
            owned.close()
    finally:
        if created:
            root.rmdir()
