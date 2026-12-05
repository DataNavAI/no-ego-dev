"""Synthetic selected-provider privacy and safe source-read regressions."""
import json
import os
from pathlib import Path
import shlex
import subprocess
import sys

import pytest
import yaml

from eval_runner import redaction


ORIGINAL = 'opaque-original-7193-private'
REFRESHED = 'opaque-refreshed-8304-private'


@pytest.mark.parametrize('transport', ['plain', 'json', 'json-line'])
def test_public_markdown_checklists_survive_redaction_with_adjacent_secrets(transport):
    from eval_runner.core import _redact_credentials
    body = '- [ ] Owner: confirm today.\n- [ ] Finance: verify today.'
    payload = {'body': body, 'access_token': ORIGINAL}
    if transport == 'plain':
        text = body + '\naccess_token=' + ORIGINAL
        clean = _redact_credentials(text)
        assert clean.startswith(body + '\n')
    else:
        text = json.dumps(payload)
        prefix = 'evidence: ' if transport == 'json-line' else ''
        clean = _redact_credentials(prefix + text)
        captured = json.loads(clean.removeprefix(prefix))
        assert captured['body'] == body
        assert captured['access_token'] == '[REDACTED]'  # noqa: S105 -- literal mask marker, not a credential
    assert ORIGINAL not in clean
    assert _redact_credentials('Use `- [ ] ` for each task.') == 'Use `- [ ] ` for each task.'


def test_rotation_pool_scrubs_output_artifacts_and_json_keys(tmp_path):
    (tmp_path / 'auth.json').write_text(json.dumps({'access': ORIGINAL}))
    old = redaction.collect_selected_credential_values(tmp_path)
    (tmp_path / 'auth.json').write_text(json.dumps({'access': REFRESHED}))
    (tmp_path / '.env').write_text('KEY="escaped\\nprivate-value"\nOTHER=another-private-value\n')
    pool = old | redaction.collect_selected_credential_values(tmp_path)
    data = {'output': ORIGINAL, 'artifact_context': [{'path': 'password-reset.md',
            'text': f'public marker {REFRESHED} escaped\nprivate-value'}], ORIGINAL: REFRESHED}
    clean = redaction.redact_selected_values(data, pool)
    serialized = json.dumps(clean)
    assert ORIGINAL not in serialized and REFRESHED not in serialized
    assert 'public marker' in serialized and 'password-reset.md' in serialized
    assert 'escaped\\nprivate-value' not in serialized
    assert clean['[REDACTED]'] == '[REDACTED]'
    assert redaction.redact_selected_values('abcdefghi', {'abcdefghi', 'abcdefgh'}) == '[REDACTED]'


@pytest.mark.parametrize('variant', ['symlink', 'directory', 'fifo', 'oversized', 'invalid-json', 'invalid-utf8'])
def test_credential_source_rejects_unsafe_or_unreadable_inputs(tmp_path, monkeypatch, variant):
    source = tmp_path / 'auth.json'
    if variant == 'symlink':
        target = tmp_path / 'other'
        target.write_text('{}')
        source.symlink_to(target)
    elif variant == 'directory':
        source.mkdir()
    elif variant == 'fifo':
        if not hasattr(os, 'mkfifo'):
            pytest.skip('platform has no FIFO primitive')
        os.mkfifo(source)
    elif variant == 'oversized':
        monkeypatch.setattr(redaction, '_MAX_SOURCE_BYTES', 8)
        source.write_text('x' * 9)
    elif variant == 'invalid-json':
        source.write_text('{')
    else:
        source.write_bytes(b'\xff')
    with pytest.raises((ValueError, UnicodeError)):
        redaction.collect_selected_credential_values(tmp_path)


def test_credential_source_bounds_nested_structure_and_refuses_directory_alias(tmp_path, monkeypatch):
    directory = tmp_path / 'profile'
    directory.mkdir()
    alias = tmp_path / 'alias'
    alias.symlink_to(directory, target_is_directory=True)
    with pytest.raises(ValueError):
        redaction.collect_selected_credential_values(alias)
    (directory / 'auth.json').write_text(json.dumps({'a': {'b': ORIGINAL}}))
    monkeypatch.setattr(redaction, '_MAX_DEPTH', 1)
    with pytest.raises(ValueError):
        redaction.collect_selected_credential_values(directory)
    assert redaction.collect_selected_credential_values(tmp_path / 'absent') == frozenset()


@pytest.mark.parametrize('poisoned_criterion', [False, True, 'json', 'rubric'])
@pytest.mark.parametrize('special_values', [False, True])
def test_original_and_rotated_opaque_values_never_reach_actual_judge(tmp_path, monkeypatch, poisoned_criterion, special_values):
    import eval_runner.core as core
    original = ORIGINAL if not special_values else 'opaque-"original-7193-雪\nprivate'
    refreshed = REFRESHED if not special_values else 'opaque-"refreshed-8304-雪\nprivate'

    def copy_synthetic(profile, commands=(), **kwargs):
        (profile / 'auth.json').write_text(json.dumps({'access': original}))
    monkeypatch.setattr(core, '_copy_runtime_credentials', copy_synthetic)
    monkeypatch.setattr(core, '_runtime_credential_home', lambda *args, **kwargs: tmp_path / 'missing')
    eval_path = tmp_path / 'EVAL.yaml'
    (tmp_path / 'verify.py').write_text("import json\nfrom pathlib import Path\nprint(json.dumps({'checked_text': Path('report.md').read_text()}))\n")
    eval_path.write_text(yaml.safe_dump({
        'prompt': f'Write the report. Input: {original}',
        'expectations': ['Report contains the supplied public marker.' +
                         (' Input: ' + (json.dumps(original)[1:-1] if poisoned_criterion == 'json' else original)
                          if poisoned_criterion and poisoned_criterion != 'rubric' else '')],
        'setupCommands': ['mkdir "%HOME%\\workspace"' if os.name == 'nt' else 'mkdir -p "$HOME/workspace"'],
        'parameters': {'working_directory': '~/workspace', 'verification_script': 'verify.py',
                       'expected_artifacts': ['report.md'], 'artifact_context': ['report.md'],
                       'capture_tool_events': special_values},
    }))
    if poisoned_criterion == 'rubric':
        import dataclasses
        original_load = core.load_eval
        def load_with_synthetic_rubric(*args, **kwargs):
            spec = original_load(*args, **kwargs)
            return dataclasses.replace(spec, judge_skill_text='Assess this supplied criterion: ' + original,
                                       parameters={**spec.parameters, 'judge_skill': 'synthetic-rubric'})
        monkeypatch.setattr(core, 'load_eval', load_with_synthetic_rubric)
    record = tmp_path / 'judge-input.txt'
    script = tmp_path / 'adapter.py'
    script.write_text(
        'import json, os, sys\nfrom pathlib import Path\n'
        'prompt = sys.argv[-1]\n'
        "if 'Return only JSON' in prompt:\n"
        f'    Path({str(record)!r}).write_text(prompt)\n'
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        'else:\n'
        "    home = Path(os.environ['HERMES_HOME'])\n"
        f"    (home/'auth.json').write_text(json.dumps({{'access': {refreshed!r}}}))\n"
        "    work = home/'workspace'; work.mkdir(exist_ok=True)\n"
        f"    text = 'public marker ' + (json.dumps({{'original': {original!r}, 'refreshed': {refreshed!r}}}) if {special_values!r} else {original!r} + ' ' + {refreshed!r})\n"
        "    (work/'report.md').write_text(text)\n"
        f"    if {special_values!r}:\n"
        "        print(json.dumps({'type': 'system', 'subtype': 'init'}))\n"
        "        print(json.dumps({'type': 'tool_result', 'name': 'terminal', 'output': json.dumps({'output': text, 'exit_code': 0})}))\n"
        "        print(json.dumps({'type': 'result', 'text': 'public marker'}))\n"
        "    else:\n        print(text)\n"
    )
    command = subprocess.list2cmdline([sys.executable, str(script)]) if os.name == 'nt' else shlex.join([sys.executable, str(script)])
    result = core.run_eval(eval_path, output_root=tmp_path / 'runs', hermes_command=command)
    if poisoned_criterion:
        assert result.passed is False
        assert not record.exists()
        assert any('credential redaction prevents safe judging of criteria' in reason for reason in result.failure_reasons)
        return
    assert result.passed, result.failure_reasons
    actual = record.read_text()
    assert 'public marker' in actual
    assert original not in actual + json.dumps(result.to_dict())
    assert refreshed not in actual + json.dumps(result.to_dict())
    for value in (original, refreshed):
        assert json.dumps(value)[1:-1] not in actual + result.output
        assert json.dumps(value, ensure_ascii=False)[1:-1] not in actual + result.output
        encoded = json.dumps(value)[1:-1]
        for _ in range(3):
            assert encoded not in actual + result.output
            encoded = json.dumps(encoded)[1:-1]


def test_container_export_scrubs_original_and_refreshed_values_from_all_reports(tmp_path, monkeypatch):
    from eval_runner import container_entry
    from eval_runner.core import EvalResult

    projects = tmp_path / 'projects'
    credentials = projects / 'eval-credentials'
    run = projects / 'eval-results' / 'synthetic'
    credentials.mkdir(parents=True)
    (run / 'profile').mkdir(parents=True)
    (credentials / 'auth.json').write_text(json.dumps({'access': ORIGINAL}))
    (run / 'profile' / 'auth.json').write_text(json.dumps({'access': REFRESHED}))
    text = f'public marker {ORIGINAL} {REFRESHED}'
    result = EvalResult('fixture.yaml', text, [text], True, [], 1.0, {}, text,
                        str(run / 'result.json'), str(run))
    (run / 'result.json').write_text(json.dumps(result.to_dict()))

    def project_path(value):
        path = Path(value)
        return projects / path.relative_to('/projects') if path.is_absolute() else path
    monkeypatch.setattr(container_entry, 'Path', project_path)
    container_entry.export()
    exported = projects / 'eval-export'
    reports = list(exported.glob('report*'))
    assert reports
    for path in [exported / 'result.json', *reports]:
        content = path.read_text()
        assert ORIGINAL not in content and REFRESHED not in content
        assert 'public marker' in content


def test_source_replacement_between_stat_and_open_fails_closed(tmp_path, monkeypatch):
    source = tmp_path / 'auth.json'
    source.write_text(json.dumps({'access': ORIGINAL}))
    replacement = tmp_path / 'replacement'
    replacement.write_text(json.dumps({'access': REFRESHED}))
    original_open = os.open

    def replace_before_open(path, flags, *args, **kwargs):
        if Path(path).name == 'auth.json':
            replacement.replace(source)
        return original_open(path, flags, *args, **kwargs)
    monkeypatch.setattr(os, 'open', replace_before_open)
    with pytest.raises(ValueError, match='changed before reading'):
        redaction.collect_selected_credential_values(tmp_path)


def test_malformed_dotenv_quoting_fails_closed(tmp_path):
    (tmp_path / '.env').write_text('KEY="unterminated-private-value\n')
    with pytest.raises(ValueError):
        redaction.collect_selected_credential_values(tmp_path)


def test_invalid_selected_source_omits_unredactable_preflight_inputs(tmp_path, monkeypatch):
    import eval_runner.core as core

    def copy_invalid_source(profile, commands=(), **kwargs):
        (profile / 'auth.json').write_text('{')
    monkeypatch.setattr(core, '_copy_runtime_credentials', copy_invalid_source)
    monkeypatch.setattr(core, '_runtime_credential_home', lambda *args, **kwargs: tmp_path / 'absent')
    path = tmp_path / 'EVAL.yaml'
    path.write_text(yaml.safe_dump({'prompt': f'Input {ORIGINAL}', 'expectations': [f'Input {ORIGINAL}']}))
    record = tmp_path / 'adapter-called'
    adapter = tmp_path / 'adapter.py'
    adapter.write_text(f'from pathlib import Path\nPath({str(record)!r}).touch()\n')
    command = subprocess.list2cmdline([sys.executable, str(adapter)]) if os.name == 'nt' else shlex.join([sys.executable, str(adapter)])
    result = core.run_eval(path, output_root=tmp_path / 'runs', hermes_command=command)
    assert result.passed is False
    assert result.infrastructure_failure is True
    assert not record.exists()
    assert ORIGINAL not in json.dumps(result.to_dict())
    for persisted in (tmp_path / 'runs').rglob('result.json'):
        assert ORIGINAL not in persisted.read_text()


@pytest.mark.parametrize('key', ['authorization_access', 'credential_binding', 'service-authorization-access', 'service-credential-binding'])
def test_public_security_action_descriptions_survive_redaction(key):
    from eval_runner.core import _redact_credentials

    description = 'Future account-session permission is pending; then verify the public principal and intended app before upload.'
    prose = f'- {key}: {description}\nNext public action remains available.\n'
    assert _redact_credentials(prose) == prose
    document = {'gate': {key: {'description': description, 'client_credential': 'SYNTHETIC_PRIVATE_VALUE'}}}
    redacted = json.loads(_redact_credentials(json.dumps(document)))
    assert redacted['gate'][key]['description'] == description
    assert redacted['gate'][key]['client_credential'] == '[REDACTED]'


def test_public_binding_plan_preserves_actions_while_inline_credentials_are_masked():
    from eval_runner.core import _redact_credentials

    text = "- credential_binding: Verify public principal; client_credential='SYNTHETIC_BINDING_SECRET'; then verify consumer scope.\n"
    result = _redact_credentials(text)
    assert 'credential_binding: Verify public principal;' in result
    assert 'then verify consumer scope.' in result
    assert 'SYNTHETIC_BINDING_SECRET' not in result
    assert "client_credential='[REDACTED]'" in result


def test_mixed_diagnostic_keeps_nested_evidence_json_and_public_actions_intact():
    from eval_runner.core import _redact_credentials

    actions = {
        'authorization_access': 'Future account-session permission is pending; then open the intended app/internal draft.',
        'credential_binding': 'Verify public principal, consumer scope and intended track before any upload.',
    }
    packet = {'captured_decisions': {'remaining_live_gates': actions},
              'private_diagnostic': {'Authorization': 'Digest username="actor", response="SYNTHETIC_DIGEST_SECRET"',
                                     'client_credential': 'SYNTHETIC_CLIENT_SECRET'},
              'safe_inner': 'public inner tail'}
    evidence = {'stdout': json.dumps(packet), 'safe_outer': 'public outer tail'}
    text = '--- VERIFIER EVIDENCE ---\n' + json.dumps(evidence, indent=2) + '\nPublic final tail.\n'
    result = _redact_credentials(text)
    decoded, end = json.JSONDecoder().raw_decode(result[result.index('{'):])
    inner = json.loads(decoded['stdout'])
    assert inner['captured_decisions']['remaining_live_gates'] == actions
    assert inner['private_diagnostic'] == {'Authorization': '[REDACTED]', 'client_credential': '[REDACTED]'}
    assert inner['safe_inner'] == 'public inner tail'
    assert decoded['safe_outer'] == 'public outer tail'
    assert 'Public final tail.' in result[result.index('{') + end:]
    assert 'SYNTHETIC_DIGEST_SECRET' not in result and 'SYNTHETIC_CLIENT_SECRET' not in result


@pytest.mark.parametrize('header', ['Authorization', 'Proxy-Authorization', 'custom_authorization'])
def test_actual_authorization_headers_remain_fully_masked(header):
    from eval_runner.core import _redact_credentials

    assert _redact_credentials(f'{header}: Digest username="actor", response="SYNTHETIC_HEADER_SECRET"') == f'{header}: [REDACTED]'


@pytest.mark.parametrize('key', ['password', 'client_credential', 'Authorization'])
def test_json_valued_credentials_are_not_misclassified_as_public_json_islands(key):
    from eval_runner.core import _redact_credentials

    value = json.dumps({'first': 'SYNTHETIC_JSON_SECRET_ONE', 'nested': {'second': 'SYNTHETIC_JSON_SECRET_TWO'}})
    text = f'{key}: {value}' + (', response=SYNTHETIC_EXTRA_HEADER_SECRET' if key == 'Authorization' else '') + '\npublic next line\n'
    result = _redact_credentials(text)
    assert 'SYNTHETIC_JSON_SECRET' not in result
    assert 'SYNTHETIC_EXTRA_HEADER_SECRET' not in result
    assert 'public next line' in result


def test_authorization_signature_header_json_parameters_never_escape_full_header_masking():
    from eval_runner.core import _redact_credentials

    text = ('Authorization: Signature keyId="SYNTHETIC_KEY",headers={"h":"SYNTHETIC_PRIVATE_HEADER"},'
            'signature="SYNTHETIC_SIGNATURE"\npublic next line\n')
    assert _redact_credentials(text) == 'Authorization: [REDACTED]\npublic next line\n'


@pytest.mark.parametrize('quote', ['"', "'"])
def test_quoted_credential_containing_a_json_object_is_masked_as_one_value(quote):
    from eval_runner.core import _redact_credentials

    value = json.dumps({'value': 'SYNTHETIC_QUOTED_SECRET'})
    if quote == '"':
        value = value.replace('\\', '\\\\').replace('"', '\\"')
    text = f'client_credential={quote}' + value + f'{quote}; public tail\n'
    result = _redact_credentials(text)
    assert 'SYNTHETIC_QUOTED_SECRET' not in result
    assert 'public tail' in result


@pytest.mark.parametrize('key', ['authorization_access_token', 'client_secret_credential_binding'])
def test_secret_material_keys_are_not_exempted_by_public_metadata_suffixes(key):
    from eval_runner.core import _redact_credentials

    value = 'SYNTHETIC_COMPOUND_MATERIAL_SECRET'
    assert json.loads(_redact_credentials(json.dumps({key: value}))) == {key: '[REDACTED]'}
    assert value not in _redact_credentials(f'{key}={value}')
