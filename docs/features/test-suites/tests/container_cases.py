import json
from pathlib import Path
import subprocess
import unittest

import pytest

from eval_runner.container import ROOT, credential_text, run_container
from eval_runner.container import main as container_main
from eval_runner.container_entry import redact_selected_credentials

checks = unittest.TestCase()


@pytest.fixture
def package(tmp_path, monkeypatch):
    directory = tmp_path / "sample"
    directory.mkdir()
    (directory / "SKILL.md").write_text("---\nname: sample\ndescription: Synthetic engine fixture\n---\n")
    (directory / "evaldata").mkdir()
    (directory / "evaldata/verify.py").write_text("print('synthetic engine boundary')\n")
    evaluation = directory / "EVAL.yaml"
    evaluation.write_text("prompt: Synthetic engine fixture\nexpectations: [Synthetic]\nparameters:\n"
                          "  verification_script: evaldata/verify.py\n  expected_artifacts: [artifact.txt]\n")
    credential = tmp_path / "provider.env"
    credential.write_text("OPENROUTER_API_KEY=synthetic-provider-secret\n")
    credential.chmod(0o600)
    monkeypatch.setattr("eval_runner.container.shutil.which", lambda _name: "/synthetic/docker")
    return evaluation, credential, tmp_path / "reports"


class DockerBoundary:
    def __init__(self, failure=None):
        self.failure = failure
        self.calls = []
        self.resources = {"container": set(), "volume": set()}
        self.image_label = ""
        self.failed_once = False
        self.copied_credentials = None
        self.judge_output = ""
        self.judge_skill = None

    def __call__(self, argv, **_options):
        arguments = argv[1:]
        if arguments[:1] == ["--context"]:
            arguments = arguments[2:]
        self.calls.append(arguments)
        if arguments[0] == "cp" and arguments[-1].endswith(":/opt/ned-eval-credentials"):
            self.copied_credentials = {filename.name: filename.read_text() for filename in Path(arguments[1]).iterdir()}
        if self.failure == "daemon":
            raise RuntimeError("synthetic private provider failure")
        stdout = ""
        if arguments[0] == "info":
            stdout = "linux"
        elif arguments[0] == "build":
            if self.failure == "build":
                return subprocess.CompletedProcess(argv, 1, "", "synthetic-provider-secret")
            self.image_label = arguments[arguments.index("--label") + 1].split("=", 1)[1]
        elif arguments[:2] == ["image", "inspect"]:
            if "{{.Id}}" not in arguments and not self.image_label:
                return subprocess.CompletedProcess(argv, 1, "", "")
            stdout = "sha256:" + "a" * 64 if "{{.Id}}" in arguments else self.image_label
        elif arguments[:2] == ["volume", "create"]:
            self.resources["volume"].add(arguments[-1])
            if self.failure == "partial-volume" and not self.failed_once:
                self.failed_once = True
                raise subprocess.TimeoutExpired(argv, 1)
        elif arguments[0] == "run":
            self.resources["container"].add(arguments[arguments.index("--name") + 1])
        elif arguments[0] == "inspect":
            stdout = "unhealthy" if self.failure == "health" else "healthy"
        elif arguments[0] in self.resources and arguments[1] == "ls":
            stdout = "\n".join(sorted(self.resources[arguments[0]]))
        elif arguments[0] in self.resources and arguments[1] == "rm":
            if self.failure == "cleanup":
                return subprocess.CompletedProcess(argv, 1, "", "synthetic-provider-secret")
            self.resources[arguments[0]].discard(arguments[-1])
        elif "eval_runner.cli" in arguments:
            if self.failure == "interrupt":
                raise KeyboardInterrupt()
            if self.failure == "timeout":
                raise subprocess.TimeoutExpired(argv, 1)
            if self.failure == "agent":
                return subprocess.CompletedProcess(argv, 2, "", "synthetic-provider-secret")
        elif arguments[-1] == "export" and self.failure == "export":
            return subprocess.CompletedProcess(argv, 1, "", "synthetic-provider-secret")
        elif arguments[0] == "cp" and ":/projects/eval-export/" in arguments[1]:
            if self.failure == "copy":
                return subprocess.CompletedProcess(argv, 1, "", "synthetic-provider-secret")
            destination = Path(arguments[2])
            if destination.name == "result.json":
                destination.write_text(json.dumps({"passed": self.failure not in {"verifier", "agent"},
                                                   "infrastructure_failure": False, "output": self.judge_output, "judge_skill": self.judge_skill}))
            else:
                destination.write_text("Synthetic evaluation-engine report only")
        return subprocess.CompletedProcess(argv, 0, stdout, "")


@pytest.mark.parametrize("failure,expected", [(None, 0), ("agent", 2), ("verifier", 2),
                                               ("health", 3), ("partial-volume", 3),
                                               ("timeout", 3), ("interrupt", 130), ("cleanup", 3),
                                               ("build", 3), ("export", 3), ("copy", 3)])
def test_owned_container_lifecycle_never_turns_failure_into_a_pass(package, failure, expected):
    evaluation, credential, output = package
    boundary = DockerBoundary(failure)
    code, directory = run_container(evaluation, output, credential, context="synthetic-context",
                                    execute=boundary, pause=lambda _seconds: None)
    checks.assertEqual(code, expected)
    receipt = json.loads((directory / "receipt.json").read_text())
    checks.assertEqual(receipt["cleanup_verified"], failure != "cleanup")
    checks.assertNotIn("synthetic-provider-secret", (directory / "receipt.json").read_text())
    if failure != "cleanup":
        checks.assertEqual(boundary.resources, {"container": set(), "volume": set()})
    launch = next((call for call in boundary.calls if call[0] == "run"), None)
    if launch:
        checks.assertNotIn("-p", launch)
        checks.assertNotIn("--privileged", launch)
        checks.assertEqual(len([argument for argument in launch if argument == "-v"]), 3)
        checks.assertTrue(all("ned-eval-" in launch[index + 1] for index, argument in enumerate(launch) if argument == "-v"))
    if failure is None:
        agent = next(index for index, call in enumerate(boundary.calls) if "eval_runner.cli" in call)
        exported = next(index for index, call in enumerate(boundary.calls) if call[-1] == "export")
        checks.assertLess(agent, exported)
        checks.assertEqual(receipt["image_id"], "sha256:" + "a" * 64)
        checks.assertEqual({name.name for name in directory.iterdir()}, {"receipt.json", "result.json", "report.html", "report.md"})


def test_credentials_and_output_preflight_fail_before_docker(package):
    evaluation, credential, output = package
    boundary = DockerBoundary()
    for text in ("PATH=/untrusted\n", "NED_DATABASE_URL=/untrusted\n", "OPENROUTER_API_KEY=\n", ""):
        credential.write_text(text)
        with checks.assertRaises(ValueError):
            run_container(evaluation, output, credential, execute=boundary)
    credential.write_text("OPENROUTER_API_KEY=synthetic-provider-secret\n")
    credential.chmod(0o644)
    with checks.assertRaises(ValueError):
        credential_text(credential, "openrouter")
    with checks.assertRaises(ValueError):
        run_container(evaluation, output, credential_file=credential, execute=boundary)
    credential.chmod(0o600)
    link = credential.with_name("linked.env")
    link.symlink_to(credential)
    with checks.assertRaises(ValueError):
        credential_text(link, "openrouter")
    with checks.assertRaises(ValueError):
        run_container(evaluation, output, credential_file=link, execute=boundary)
    with checks.assertRaises(ValueError):
        run_container(evaluation, ROOT / ".forbidden-eval-output", credential, execute=boundary)
    checks.assertEqual(boundary.calls, [])


def test_unreachable_daemon_is_infrastructure_failure_not_behavioral_pass(package):
    evaluation, credential, output = package
    code, directory = run_container(evaluation, output, credential, execute=DockerBoundary("daemon"))
    checks.assertEqual(code, 3)
    receipt = json.loads((directory / "receipt.json").read_text())
    checks.assertEqual(receipt["status"], "infrastructure_failed")
    checks.assertFalse(receipt["cleanup_verified"])


def test_missing_docker_and_unsafe_package_never_execute_an_agent(package, monkeypatch):
    evaluation, credential, output = package
    boundary = DockerBoundary()
    monkeypatch.setattr("eval_runner.container.shutil.which", lambda _name: None)
    with checks.assertRaises(RuntimeError):
        run_container(evaluation, output, credential, execute=boundary)
    (evaluation.parent / ".env").write_text("synthetic forbidden runtime state")
    with checks.assertRaises(ValueError):
        run_container(evaluation, output, credential, execute=boundary)
    checks.assertEqual(boundary.calls, [])


def test_root_case_stages_owner_and_declared_skills_without_exporting_a_host_profile(package, tmp_path, monkeypatch):
    evaluation, credential, output = package
    repository = tmp_path / "repository"
    repository.mkdir()
    (repository / "distribution.yaml").write_text("name: synthetic-runtime\n")
    (repository / "config.yaml").write_text("model:\n  provider: openrouter\n  default: synthetic-model\n")
    skill = repository / "skills/sample"
    skill.parent.mkdir()
    evaluation.parent.rename(skill)
    other = repository / "skills/other"
    other.mkdir()
    (other / "SKILL.md").write_text("---\nname: other\ndescription: Synthetic dependency\n---\n")
    selected = skill / "EVAL.yaml"
    selected.write_text("cases:\n  - id: workflow\n    prompt: Synthetic engine workflow\n    expectations: [Synthetic]\n    parameters:\n"
                        "      skills: [sample, other]\n      verification_script: evaldata/verify.py\n"
                        "      expected_artifacts: [artifact.txt]\n")
    monkeypatch.setattr("eval_runner.container.ROOT", repository)
    boundary = DockerBoundary()
    code, _directory = run_container(selected, output, credential, image="explicit-image", case_id="workflow", execute=boundary)
    checks.assertEqual(code, 0)
    copied = [call for call in boundary.calls if call[0] == "cp"]
    for name in ("sample", "other"):
        checks.assertEqual(sum(call[-1].endswith(":/opt/ned/skills/" + name) for call in copied), 1)
    checks.assertTrue(any("/opt/ned/skills/sample/EVAL.yaml" in call for call in boundary.calls))
    checks.assertTrue(any("--case" in call and "workflow" in call for call in boundary.calls))
    nested = skill / "evaldata/EVAL.yaml"
    nested.write_text("prompt: invalid nested definition\nexpectations: [synthetic]\n")
    with checks.assertRaisesRegex(ValueError, "canonical root"):
        run_container(nested, output, credential, execute=DockerBoundary())
    nested.unlink()
    checks.assertFalse(any(call[:2] == ["image", "rm"] for call in boundary.calls))
    orphan = repository / "EVAL.yaml"
    orphan.write_text("prompt: Synthetic orphan\nexpectations: [Synthetic]\n")
    orphan_boundary = DockerBoundary()
    with checks.assertRaisesRegex(ValueError, "canonical root"):
        run_container(orphan, output, credential, execute=orphan_boundary)
    checks.assertEqual(orphan_boundary.calls, [])
    for invalid in ("['../escape']", "[missing]"):
        selected.write_text(selected.read_text().replace("[sample, other]", invalid))
        invalid_boundary = DockerBoundary()
        with checks.assertRaises((ValueError, FileNotFoundError)):
            run_container(selected, output, credential, case_id="workflow", execute=invalid_boundary)
        checks.assertEqual(invalid_boundary.calls, [])
        selected.write_text(selected.read_text().replace(invalid, "[sample, other]"))
    alias = skill / "EVAL-alias.yaml"
    alias.symlink_to(selected)
    with checks.assertRaisesRegex(ValueError, "symlink"):
        run_container(alias, output, credential, execute=DockerBoundary())
    target = repository / "dependency-target"
    other.rename(target)
    other.symlink_to(target, target_is_directory=True)
    with checks.assertRaisesRegex(ValueError, "Invalid evaluation skill package"):
        run_container(selected, output, credential, case_id="workflow", execute=DockerBoundary())


def test_oauth_home_copies_only_selected_provider_and_preserves_source(package, tmp_path):
    evaluation, _credential, output = package
    home = tmp_path / "private-home"
    home.mkdir(mode=0o700)
    (home / "config.yaml").write_text("model:\n  provider: openai-codex\n  default: synthetic-model\n")
    auth = {"active_provider": "openai-codex", "providers": {
        "openai-codex": {"access_token": "synthetic-selected-token"},
        "openrouter": {"api_key": "synthetic-unselected-secret"}},
        "credential_pool": {"openrouter": [{"key": "synthetic-unselected-pool"}]}}
    (home / "auth.json").write_text(json.dumps(auth))
    (home / "auth.json").chmod(0o600)
    (home / ".env").write_text("OPENROUTER_API_KEY=synthetic-unselected-env\nPATH=/untrusted\n")
    (home / ".env").chmod(0o600)
    (home / "sessions.db").write_text("synthetic-private-session")
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation.parent, output, credential_home=home, execute=boundary)
    checks.assertEqual(code, 0)
    copied = boundary.copied_credentials
    checks.assertEqual(set(copied), {"auth.json", ".env"})
    checks.assertEqual(json.loads(copied["auth.json"])["providers"], {"openai-codex": auth["providers"]["openai-codex"]})
    checks.assertNotIn("synthetic-unselected", str(copied))
    checks.assertEqual(json.loads((home / "auth.json").read_text()), auth)
    checks.assertEqual((home / "sessions.db").read_text(), "synthetic-private-session")
    checks.assertFalse(Path(next(call[1] for call in boundary.calls if call[0] == "cp" and call[-1].endswith(":/opt/ned-eval-credentials"))).exists())
    (home / "auth.json").chmod(0o644)
    rejected = DockerBoundary()
    with checks.assertRaises(ValueError):
        run_container(evaluation, output, credential_home=home, execute=rejected)
    checks.assertEqual(rejected.calls, [])


def test_provider_override_cannot_inherit_another_providers_endpoint(package, tmp_path):
    evaluation, _credential, output = package
    home = tmp_path / "home"
    home.mkdir()
    (home / "config.yaml").write_text("model:\n  provider: openrouter\n  default: synthetic-source\n  base_url: https://old-provider.invalid/v1\n")
    (home / "auth.json").write_text(json.dumps({"providers": {"openai-codex": {"access_token": "synthetic-selected"}}}))
    (home / "auth.json").chmod(0o600)
    with checks.assertRaises(ValueError):
        run_container(evaluation, output, credential_home=home, provider="openai-codex", execute=DockerBoundary())
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation, output, credential_home=home, provider="openai-codex", model="synthetic-model", execute=boundary)
    checks.assertEqual(code, 0)
    prepared = next(command for command in boundary.calls if "prepare" in command)
    checks.assertNotIn("--base-url", prepared)


def test_generic_skill_without_deterministic_verifier_uses_real_evaluator(package):
    evaluation, credential, output = package
    evaluation.write_text("prompt: Synthetic agent task\nexpectations: [Observable synthetic outcome]\n")
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation.parent, output, credential, execute=boundary)
    checks.assertEqual(code, 0)
    checks.assertTrue(any("eval_runner.cli" in command for command in boundary.calls))


def test_private_host_source_staging_exposes_only_public_package_to_hermes(package):
    evaluation, credential, output = package
    evaluation.parent.chmod(0o700)
    evaluation.chmod(0o600)
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation, output, credential, execute=boundary)
    checks.assertEqual(code, 0)
    normalizations = [command for command in boundary.calls if "chmod" in command]
    checks.assertTrue(any(command[-3:] == ["-R", "a+rX", "/opt/ned/skills/sample"] for command in normalizations))
    checks.assertTrue(any(command[-2:] == ["0644", "/opt/ned-eval/entry.py"] for command in normalizations))
    checks.assertTrue(all("credentials" not in command[-1] for command in normalizations))
    checks.assertEqual(evaluation.parent.stat().st_mode & 0o777, 0o700)
    checks.assertEqual(credential.stat().st_mode & 0o777, 0o600)


def test_export_removes_selected_opaque_credentials_even_without_key_labels(tmp_path):
    (tmp_path / "auth.json").write_text(json.dumps({"providers": {"sample": {"access_token": "opaque-oauth-credential"}}}))
    (tmp_path / ".env").write_text('SAMPLE_API_KEY="opaque-api-credential"\n')
    result = redact_selected_credentials({"output": "opaque-oauth-credential opaque-api-credential", "nested": ["safe"]}, tmp_path)
    checks.assertEqual(result, {"output": "[REDACTED] [REDACTED]", "nested": ["safe"]})
    (tmp_path / "auth.json").write_text(json.dumps({"providers": {"sample": {"access_token": "refreshed-oauth-credential"}}}))
    checks.assertEqual(redact_selected_credentials({"output": "refreshed-oauth-credential"}, tmp_path), {"output": "[REDACTED]"})


@pytest.mark.parametrize("format_name", ["dotenv", "auth-json"])
def test_standalone_credential_file_needs_no_host_hermes(package, monkeypatch, format_name):
    evaluation, credential, output = package
    monkeypatch.setenv("HERMES_HOME", "/missing-host-hermes")
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", "/missing-host-hermes")
    requested = []

    def executable(name):
        requested.append(name)
        checks.assertEqual(name, "docker")
        return "/synthetic/docker"

    monkeypatch.setattr("eval_runner.container.shutil.which", executable)
    if format_name == "auth-json":
        credential.write_text(json.dumps({"providers": {
            "openrouter": {"api_key": "synthetic-selected-key"},
            "openai-codex": {"access_token": "synthetic-unselected-token"}}}))
    original = credential.read_bytes()
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation, output, credential_file=credential, execute=boundary)
    checks.assertEqual(code, 0)
    checks.assertEqual(requested, ["docker"])
    checks.assertEqual(credential.read_bytes(), original)
    if format_name == "auth-json":
        copied = json.loads(boundary.copied_credentials["auth.json"])
        checks.assertEqual(copied["providers"], {"openrouter": {"api_key": "synthetic-selected-key"}})
        checks.assertNotIn("synthetic-unselected-token", str(boundary.copied_credentials))


def test_credential_path_environment_is_fallback_not_override(package, monkeypatch):
    evaluation, credential, output = package
    calls = []
    monkeypatch.setenv("NED_EVAL_CREDENTIAL_FILE", str(credential))

    def selected(**options):
        calls.append(options)
        return 0, output

    monkeypatch.setattr("eval_runner.container.run_container", selected)
    base = [str(evaluation), "--output-root", str(output)]
    checks.assertEqual(container_main(base), 0)
    checks.assertEqual(calls[-1]["credential_file"], credential)
    checks.assertEqual(container_main([*base, "--env-file", str(credential)]), 0)
    checks.assertIsNone(calls[-1]["credential_file"])
    checks.assertEqual(calls[-1]["env_file"], credential)
    monkeypatch.delenv("NED_EVAL_CREDENTIAL_FILE")
    with checks.assertRaises(SystemExit) as missing:
        container_main(base)
    checks.assertEqual(missing.exception.code, 2)


def test_eval_boot_owns_its_runtime_without_attaching_to_container_s6(package):
    evaluation, credential, output = package
    boundary = DockerBoundary()
    code, _directory = run_container(evaluation, output, credential, execute=boundary)
    checks.assertEqual(code, 0)
    launch = next(call for call in boundary.calls if call[0] == 'run')
    checks.assertIn('--init', launch)
    checks.assertEqual(launch[launch.index('--entrypoint') + 1], '/bin/sh')
    checks.assertIn('--health-cmd', launch)
    checks.assertIn('runtime-health', launch[launch.index('--health-cmd') + 1])
    checks.assertIn('exec sleep infinity', launch[-1])
    checks.assertNotIn('-p', launch)
    readiness = next(index for index, call in enumerate(boundary.calls) if call[0] == 'inspect')
    evaluation_call = next(index for index, call in enumerate(boundary.calls) if 'eval_runner.cli' in call)
    checks.assertLess(readiness, evaluation_call)


@pytest.mark.parametrize('toolsets',[None,[],['terminal','terminal'],['all'],[{}],'terminal',['terminal']])
def test_unsupported_case_toolsets_fail_before_docker_mutation(package,toolsets):
    evaluation,credential,output=package
    evaluation.write_text(json.dumps({'prompt':'Synthetic input','expectations':['Synthetic outcome'],'parameters':{'toolsets':toolsets}}))
    boundary=DockerBoundary()
    with pytest.raises(ValueError,match='toolsets'):
        run_container(evaluation,output,credential,execute=boundary)
    checks.assertEqual(boundary.calls,[])


@pytest.mark.parametrize('budget',[None,True,0,-1,7201,1.5,'1200'])
def test_invalid_case_budget_fails_before_docker_mutation(package,budget):
    evaluation,credential,output=package
    evaluation.write_text(json.dumps({'prompt':'Synthetic input','expectations':['Synthetic outcome'],'parameters':{'timeout_seconds':budget}}))
    boundary=DockerBoundary()
    with pytest.raises(ValueError,match='timeout_seconds'):
        run_container(evaluation,output,credential,execute=boundary)
    checks.assertEqual(boundary.calls,[])


@pytest.mark.parametrize('enabled', [None, False, True])
def test_tool_event_capture_only_changes_task_agent_transport(package, enabled):
    evaluation, credential, output = package
    definition = {'prompt': 'Perform the synthetic task', 'expectations': ['Task outcome']}
    if enabled is not None:
        definition['parameters'] = {'capture_tool_events': enabled}
    evaluation.write_text(json.dumps(definition))
    boundary = DockerBoundary()
    code, directory = run_container(evaluation, output, credential, execute=boundary, pause=lambda _: None)
    checks.assertEqual(code, 0)
    command = next(call for call in boundary.calls if 'eval_runner.cli' in call)
    task = command[command.index('--hermes-command') + 1]
    judge = command[command.index('--judge-command') + 1]
    checks.assertEqual('--format stream-json' in task, enabled is True)
    checks.assertEqual(judge, 'hermes chat -t skills')
    checks.assertTrue(json.loads((directory / 'receipt.json').read_text())['cleanup_verified'])
    checks.assertEqual(boundary.resources, {'container': set(), 'volume': set()})


@pytest.mark.parametrize('value', ['true', 1, None, [], {}])
def test_invalid_tool_event_capture_fails_before_docker_mutation(package, value):
    evaluation, credential, output = package
    evaluation.write_text(json.dumps({'prompt': 'Synthetic task', 'expectations': ['Outcome'],
                                     'parameters': {'capture_tool_events': value}}))
    boundary = DockerBoundary()
    with pytest.raises(ValueError, match='capture_tool_events'):
        run_container(evaluation, output, credential, execute=boundary)
    checks.assertEqual(boundary.calls, [])

@pytest.mark.parametrize("reports_rubric", [True, False])
def test_judge_skill_package_is_delivered_to_the_container(package, monkeypatch, reports_rubric):
    evaluation, credential, output = package
    root = output.parent / 'synthetic-distribution'
    rubric = root / 'skills/synthetic-rubric'
    rubric.mkdir(parents=True)
    (rubric / 'SKILL.md').write_text('---\nname: synthetic-rubric\ndescription: Engine fixture\n---\nCheck the outcome.\n')
    monkeypatch.setattr('eval_runner.core.__file__', str(root / 'eval_runner/core.py'))
    # Other runtime files remain in the real distribution; only dependency lookup
    # is redirected through a minimal proxy root containing the required files.
    for name in ['config.yaml', 'eval_runner']:
        import shutil
        source = ROOT / name
        if source.is_dir():
            shutil.copytree(source, root / name)
        else:
            shutil.copy2(source, root / name)
    monkeypatch.setattr('eval_runner.container.ROOT', root)
    evaluation.write_text(evaluation.read_text() + '  judge_skill: synthetic-rubric\n')
    boundary = DockerBoundary()
    import hashlib
    digest = hashlib.sha256((rubric / 'SKILL.md').read_text().encode('utf-8')).hexdigest()
    # An author-spoofable output marker cannot replace engine metadata.
    boundary.judge_output = f"--- JUDGE SKILL ---\nsynthetic-rubric SHA-256: {digest}"
    if reports_rubric:
        boundary.judge_skill = {"name": "synthetic-rubric", "sha256": digest}
    code, directory = run_container(evaluation, output, credential, image='synthetic-image',
                                    execute=boundary, pause=lambda _seconds: None)
    checks.assertEqual(code, 0 if reports_rubric else 3)
    copies = [call for call in boundary.calls if call[0] == 'cp']
    checks.assertTrue(any(call[1] == str(rubric) and call[2].endswith(':/opt/ned/skills/synthetic-rubric') for call in copies))
    checks.assertTrue(json.loads((directory / 'receipt.json').read_text())['cleanup_verified'])
