"""Evaluation-engine tests only: no skill acceptance or live credentials."""
import json
from pathlib import Path
import stat

import pytest
import yaml
import eval_runner.core as eval_core
from eval_runner.core import load_eval

from eval_runner.suite import persist, run_suite, select_evals


@pytest.fixture
def candidate(tmp_path):
    root = tmp_path / 'checkout'
    root.mkdir()
    (root / 'config.yaml').write_text('model:\n  provider: openai-codex\n  default: gpt-5.3-codex\n')
    files = []
    for area, name in [('skills', 'one'), ('skills', 'two'), ('skills', 'three')]:
        directory = root / area / name
        directory.mkdir(parents=True)
        filename = directory / 'EVAL.yaml'
        filename.write_text('prompt: synthetic\nexpectations: [synthetic]\n')
        if '/' not in name:
            (directory / 'SKILL.md').write_text('Synthetic skill boundary fixture')
        files.append(filename)
    (root / 'workflows').mkdir()  # Legacy empty tree must not supply evaluations.
    return root, files, tmp_path / 'results'


def run(candidate, execute, **kwargs):
    root, files, output = candidate
    return run_suite(files, output, {'credential_file': Path('/synthetic/private.json')}, root=root,
                     execute=execute, identity=lambda _: ('a' * 40, True), **kwargs)


def test_discovery_deduplicates_and_rejects_every_missing_or_outside_selector(candidate):
    root, files, _ = candidate
    assert select_evals(root=root) == sorted(files)
    assert select_evals(['skills/one'], ['one,two,three'], root=root) == sorted(files)
    for paths, skills in [(['skills/one', 'missing'], []), (['/'], []), ([root], []), ([], ['one,']), ([], ['one,missing'])]:
        with pytest.raises(ValueError):
            select_evals(paths, skills, root=root)
    assert select_evals(['skills/three/EVAL.yaml'], root=root) == [files[2]]
    for relative in ('one/EVAL-boundary.yaml','one/EVAL.yml','one/EVAL.extra.YAML','one/Eval.extra.yaml','lowercase/eval.yaml','one/evaldata/flow/EVAL.yaml'):
        variant=root/'skills'/relative
        variant.parent.mkdir(parents=True,exist_ok=True)
        variant.write_text(files[0].read_text())
        with pytest.raises(ValueError,match='canonical root'):
            select_evals(root=root)
        variant.unlink()
    # Two-step rename changes the actual entry case on macOS's default
    # case-insensitive filesystem as well as on Linux.
    temporary = files[0].with_name('rename.tmp')
    lowercase = files[0].with_name('eval.yaml')
    files[0].rename(temporary)
    temporary.rename(lowercase)
    try:
        with pytest.raises(ValueError, match='canonical root'):
            select_evals(root=root)
    finally:
        lowercase.rename(temporary)
        temporary.rename(files[0])
    alias = files[0].with_name('EVAL-alias.yaml')
    alias.symlink_to(files[0])
    with pytest.raises(ValueError, match='symlink'):
        select_evals(root=root)
    alias.unlink()
    orphan = root / 'skills/orphan/EVAL.yaml'
    orphan.parent.mkdir()
    orphan.write_text('prompt: synthetic\nexpectations: [synthetic]\n')
    with pytest.raises(ValueError, match='canonical root'):
        select_evals(root=root)
    orphan.unlink()
    orphan.parent.rmdir()
    files[1].unlink()
    with pytest.raises(ValueError, match='missing EVAL'):
        select_evals(root=root)


def test_mixed_results_are_persisted_with_commit_and_no_raw_exception_or_credentials(candidate):
    calls = []
    def execute(filename, output, **options):
        calls.append(filename)
        if len(calls) == 3:
            raise RuntimeError('SYNTHETIC_SECRET_MUST_NEVER_PUBLISH')
        reports = output / filename.parent.name
        reports.mkdir()
        (reports / 'receipt.json').write_text(json.dumps({'cleanup_verified': True, 'image_id': 'sha256:' + 'b' * 64}))
        (reports / 'result.json').write_text(json.dumps({'output': 'SYNTHETIC_SECRET_MUST_NEVER_PUBLISH', 'token_counts': {
            'prompt_tokens': 7, 'completion_tokens': True, 'total_tokens': 10**13, 'unexpected': 'SYNTHETIC_SECRET'}}))
        return [0, 2][len(calls) - 1], reports
    code, directory = run(candidate, execute)
    assert code == 3
    summary = json.loads((directory / 'summary.json').read_text())
    assert [item['status'] for item in summary['evaluations']] == ['passed', 'failed', 'infrastructure_failed']
    assert summary['commit'] == 'a' * 40 and summary['dirty'] is True
    assert summary['provider'] == 'openai-codex'
    assert summary['evaluations'][0]['token_counts'] == {'prompt_tokens': 7}
    assert summary['evaluations'][0]['cleanup_verified'] is True
    assert summary['evaluations'][0]['image_id'] == 'sha256:' + 'b' * 64
    assert all(len(item['package_sha256']) == 64 for item in summary['evaluations'])
    assert 'SYNTHETIC_SECRET' not in (directory / 'summary.json').read_text()
    assert '/synthetic/private.json' not in (directory / 'summary.json').read_text()
    for filename in (directory / 'summary.json', directory / 'summary.html'):
        assert stat.S_IMODE(filename.stat().st_mode) == 0o600


@pytest.mark.parametrize('outcome,expected', [(0, 'passed'), (2, 'failed'), (3, 'infrastructure_failed')])
def test_aggregate_status_and_same_sha_repeat_have_independent_history(candidate, outcome, expected):
    first_code, first = run(candidate, lambda _path, output, **_: (outcome, output / 'reports'))
    candidate[1][0].write_text('prompt: changed synthetic input\nexpectations: [synthetic]\n')
    second_code, second = run(candidate, lambda _path, output, **_: (outcome, output / 'reports'))
    assert first_code == second_code == outcome and first != second
    for directory in (first, second):
        result = json.loads((directory / 'summary.json').read_text())
        assert result['status'] == expected and result['finished_at']
    before = json.loads((first / 'summary.json').read_text())['evaluations']
    after = json.loads((second / 'summary.json').read_text())['evaluations']
    assert before[0]['package_sha256'] != after[0]['package_sha256']
    assert before[1]['package_sha256'] == after[1]['package_sha256']


@pytest.mark.parametrize('interruption', [KeyboardInterrupt, InterruptedError])
def test_interruption_accounts_for_unexecuted_packages(candidate, interruption):
    calls = []
    def execute(filename, _output, **_):
        calls.append(filename)
        raise interruption
    code, directory = run(candidate, execute)
    result = json.loads((directory / 'summary.json').read_text())
    assert code == 130 and len(calls) == 1
    assert [item['status'] for item in result['evaluations']] == ['interrupted', 'not_run', 'not_run']


def test_storage_failure_prevents_later_inference(candidate):
    calls = []
    saves = []
    def save(summary, directory):
        saves.append(summary['status'])
        if len(saves) > 2:
            raise OSError('SYNTHETIC_PRIVATE_STORAGE_ERROR')
        persist(summary, directory)
    def execute(filename, output, **_):
        calls.append(filename)
        return 0, output / 'reports'
    with pytest.raises(OSError):
        run(candidate, execute, save=save)
    assert len(calls) == 1
    result = json.loads(next(candidate[2].glob('suite-*/summary.json')).read_text())
    assert result['status'] == 'running'
    assert result['evaluations'][0]['status'] == 'running'


def test_deadline_and_missing_credentials_never_claim_pass(candidate):
    def forbidden(*_, **__):
        pytest.fail('Model inference must not start')
    ticks = iter([0, 2])
    code, directory = run(candidate, forbidden, suite_timeout=1, clock=lambda: next(ticks))
    assert code == 3
    assert all(item['status'] == 'not_run' for item in json.loads((directory / 'summary.json').read_text())['evaluations'])
    root, files, output = candidate
    code, directory = run_suite(files, output, {}, root=root, execute=forbidden, identity=lambda _: ('b' * 40, False))
    assert code == 3 and json.loads((directory / 'summary.json').read_text())['status'] == 'infrastructure_failed'


def test_summary_html_escapes_metadata_and_rejects_checkout_output(candidate):
    _, directory = run(candidate, lambda _path, output, **_: (0, output / 'reports'))
    summary = json.loads((directory / 'summary.json').read_text())
    summary['evaluations'][0]['package'] = '<script>hostile()</script>'
    persist(summary, directory)
    assert '<script>' not in (directory / 'summary.html').read_text()
    assert '&lt;script&gt;' in (directory / 'summary.html').read_text()
    root, files, _ = candidate
    with pytest.raises(ValueError):
        run_suite(files, root / 'results', {}, root=root)


def test_root_cases_have_distinct_outcomes_selection_and_safe_transport(candidate):
    from eval_runner.artifacts import pack_summary, unpack_summary
    root,files,output=candidate
    files[0].write_text('cases:\n  - id: first\n    prompt: one\n    expectations: [one]\n  - id: second\n    prompt: two\n    expectations: [two]\n')
    calls=[]
    def execute(path,directory,**options):
        calls.append((path,options.get('case_id')))
        return (2 if options.get('case_id')=='first' else 0), directory/'synthetic-report'
    code,directory=run_suite([files[0]],output,{'credential_file':Path('/synthetic/private')},root=root,execute=execute,identity=lambda _:('a'*40,False))
    data=json.loads((directory/'summary.json').read_text())
    assert code==2 and calls==[(files[0],'first'),(files[0],'second')]
    assert [row['status'] for row in data['evaluations']]==['failed','passed']
    assert unpack_summary(pack_summary(data),data['run_id'])==data
    assert ' / second' in (directory/'summary.html').read_text()
    calls.clear()
    code,directory=run_suite([files[0]],output,{'credential_file':Path('/synthetic/private')},root=root,execute=execute,identity=lambda _:('a'*40,False),cases=['second,second'])
    assert code==0 and calls==[(files[0],'second')]
    calls.clear()
    with pytest.raises(ValueError,match='selector'):
        run_suite([files[0]],output,{},root=root,execute=execute,cases=['missing'])
    assert calls==[]
    data['evaluations'][1]['case_id']='first'
    with pytest.raises(ValueError,match='duplicate'):
        pack_summary(data)


def test_named_cases_load_owner_relative_inputs_without_silent_default(tmp_path):
    package=tmp_path/'synthetic'
    package.mkdir()
    (package/'SKILL.md').write_text('Synthetic case owner')
    (package/'evaldata').mkdir()
    (package/'evaldata/input.md').write_text('Delivered synthetic fixture')
    evaluation=package/'EVAL.yaml'
    evaluation.write_text(yaml.safe_dump({'cases':[
        {'id':'first','prompt':'First input','expectations':['First outcome'],'parameters':{'fixture':'evaldata/input.md'}},
        {'id':'second','prompt':'Second input','expectations':['Second outcome']},
    ]}))
    assert eval_core.eval_case_ids(evaluation)==['first','second']
    with pytest.raises(ValueError,match='case'):
        load_eval(evaluation)
    spec=load_eval(evaluation,case_id='first')
    assert spec.prompt=='First input' and spec.fixture_text=='Delivered synthetic fixture' and spec.case_id=='first'
    assert load_eval(evaluation,case_id='second').fixture_text is None
    with pytest.raises(ValueError,match='case'):
        load_eval(evaluation,case_id='missing')
    evaluation.write_text('prompt: legacy input\nexpectations: [legacy outcome]\n')
    assert eval_core.eval_case_ids(evaluation)==[None] and load_eval(evaluation).case_id is None
    with pytest.raises(ValueError,match='case'):
        load_eval(evaluation,case_id='first')


@pytest.mark.parametrize('definition',[
    {'cases':[]}, {'cases':None}, {'cases':[{}]},
    {'prompt':'ambiguous','cases':[{'id':'first'}]},
    {'cases':[{'id':'same'},{'id':'same'}]},
    {'cases':[{'id':'../escape'}]}, {'cases':[{'id':'first','cases':[]}]},
])
def test_invalid_case_inventory_fails_before_execution(tmp_path,definition):
    evaluation=tmp_path/'EVAL.yaml'
    evaluation.write_text(yaml.safe_dump(definition))
    with pytest.raises(ValueError):
        eval_core.eval_case_ids(evaluation)


def test_isolated_profiles_receive_public_plugins_but_not_host_runtime_state(tmp_path,monkeypatch):
    source=tmp_path/'source'
    (source/'eval_runner').mkdir(parents=True)
    plugin=source/'plugins/ned'
    plugin.mkdir(parents=True)
    (plugin/'plugin.yaml').write_text('name: synthetic plugin')
    (source/'auth.json').write_text('never copy host auth')
    (source/'sessions.db').write_text('never copy host runtime')
    monkeypatch.setattr(eval_core,'__file__',str(source/'eval_runner/core.py'))
    destination=tmp_path/'profile'
    destination.mkdir()
    eval_core._copy_distribution(destination)
    assert (destination/'plugins/ned/plugin.yaml').read_text()=='name: synthetic plugin'
    assert not (destination/'auth.json').exists() and not (destination/'sessions.db').exists()


def test_duplicate_yaml_case_keys_cannot_erase_selected_work(tmp_path):
    evaluation=tmp_path/'EVAL.yaml'
    evaluation.write_text('cases: [{id: first}]\ncases: [{id: second}]\n')
    with pytest.raises(yaml.YAMLError,match='duplicate'):
        eval_core.eval_case_ids(evaluation)


def test_cli_retains_case_identity_after_execution_failure_and_continues(tmp_path, monkeypatch):
    from eval_runner import cli
    evaluation = tmp_path / 'EVAL.yaml'
    evaluation.write_text(yaml.safe_dump({'cases': [
        {'id': name, 'prompt': 'synthetic', 'expectations': ['observable']}
        for name in ('broken', 'healthy')
    ]}))
    calls = []
    captured = []

    def execute(path, **options):
        identity = options['case_id']
        calls.append((path, identity))
        if identity == 'broken':
            raise RuntimeError('synthetic execution failure')
        return eval_core.EvalResult(str(path), 'synthetic', ['observable'], True, [], 0.1,
                                    {}, 'observed', '', '', case_id=identity)

    def report(results, prefix, **options):
        captured.extend(results)
        return prefix.with_suffix('.html'), None

    monkeypatch.setattr(cli, 'run_eval', execute)
    monkeypatch.setattr(cli, 'render_reports', report)
    assert cli.main([str(evaluation), '--output-root', str(tmp_path / 'output')]) == 3
    assert [identity for _, identity in calls] == ['broken', 'healthy']
    assert [(item.case_id, item.infrastructure_failure, item.passed) for item in captured] == [
        ('broken', True, False), ('healthy', False, True),
    ]


@pytest.mark.parametrize("declared_budget", [1, 1200, 7200])
def test_case_budget_defaults_explicit_override_and_suite_deadline(candidate, declared_budget):
    root, files, output = candidate
    files[0].write_text(yaml.safe_dump({'prompt': 'synthetic', 'expectations': ['observable'],
                                      'parameters': {'timeout_seconds': declared_budget}}))
    calls = []

    def execute(filename, directory, **options):
        calls.append(options['timeout'])
        reports = directory / str(len(calls))
        reports.mkdir()
        (reports / 'receipt.json').write_text(json.dumps({'cleanup_verified': True}))
        return 0, reports

    for override, deadline, expected in [(None, 18000, [declared_budget, 600, 600]),
                                         (90, 18000, [90, 90, 90]),
                                         (90, 50, [50, 50, 50])]:
        calls.clear()
        options = {'credential_file': Path('/synthetic/private.json')}
        if override is not None:
            options['timeout'] = override
        code, _ = run_suite(files, output, options, root=root, execute=execute,
                            identity=lambda _: ('a' * 40, False), clock=lambda: 0,
                            suite_timeout=deadline)
        assert code == 0
        assert calls == expected


def test_default_daily_suite_finishes_all_cases_beyond_five_hours_without_extending_cases(candidate):
    root, files, _ = candidate
    for filename in files:
        filename.write_text(yaml.safe_dump({'cases': [
            {'id': f'case-{number}', 'prompt': 'Synthetic task', 'expectations': ['Synthetic result']}
            for number in range(16)]}))
    elapsed = [0]
    budgets = []
    def execute(_filename, directory, **options):
        budgets.append(options['timeout'])
        elapsed[0] += 400  # Each synthetic case stays within its unchanged 600-second limit.
        reports = directory / f'report-{len(budgets)}'
        reports.mkdir()
        (reports / 'receipt.json').write_text(json.dumps({'cleanup_verified': True}))
        return 0, reports
    code, directory = run(candidate, execute, clock=lambda: elapsed[0])
    summary = json.loads((directory / 'summary.json').read_text())
    assert elapsed[0] == 19200
    assert code == 0 and summary['status'] == 'passed'
    assert len(summary['evaluations']) == 48
    assert all(row['status'] == 'passed' and row['cleanup_verified'] for row in summary['evaluations'])
    assert budgets == [600] * 48


@pytest.mark.parametrize('budget,accepted', [(18001, True), (28800, True), (28801, False), (0, False)])
def test_suite_cli_accepts_full_daily_budget_and_rejects_outside_boundary(candidate, monkeypatch, capsys, budget, accepted):
    import eval_runner.suite as suite
    root, files, _ = candidate
    monkeypatch.setattr(suite, 'ROOT', root)
    monkeypatch.setattr(suite, 'select_evals', lambda *_args: files)
    if accepted:
        assert suite.main(['--list', '--suite-timeout', str(budget)]) == 0
        assert 'skills/one/EVAL.yaml' in capsys.readouterr().out
    else:
        with pytest.raises(SystemExit) as error:
            suite.main(['--list', '--suite-timeout', str(budget)])
        assert error.value.code == 2
        assert '1..28800s' in capsys.readouterr().err
