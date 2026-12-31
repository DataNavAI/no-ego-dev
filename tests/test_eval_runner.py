from pathlib import Path
from types import SimpleNamespace
import inspect
import json
import os
import shlex
import stat
import subprocess
import sys
import time

import pytest
import yaml

import eval_runner.core as eval_core
from eval_runner.cli import main as eval_runner_main
from eval_runner.core import (
    _build_oneshot_command,
    _redact_credentials,
    _run_oneshot_command,
    EvalResult,
    discover_eval_files,
    load_eval,
    render_reports,
    run_eval,
)


def _base_command_line(argv: list[str]) -> str:
    """Serialize a base command parsed into argv by _build_oneshot_command; never use for shell commands."""
    return subprocess.list2cmdline(argv) if os.name == "nt" else shlex.join(argv)


def _fake_hermes_command(tmp_path: Path, output: str = "done appears") -> str:
    script = tmp_path / "fake_hermes.py"
    script.write_text(
        "import json, os, sys\n"
        "assert os.environ.get('HERMES_HOME'), 'HERMES_HOME must point at the isolated eval profile'\n"
        "assert os.environ.get('HOME') == os.environ['HERMES_HOME'], 'HOME must be isolated with HERMES_HOME'\n"
        "prompt = sys.argv[-1] if sys.argv else ''\n"
        "if 'Return only JSON' in prompt:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        "else:\n"
        f"    print({output!r})\n"
    )
    return f"{sys.executable} {script}"


def _rate_limited_judge_command(tmp_path: Path) -> str:
    script = tmp_path / "rate_limited_judge.py"
    script.write_text(
        "import sys\n"
        "print('HTTP 429: usage_limit_reached', file=sys.stderr)\n"
        "raise SystemExit(1)\n"
    )
    return f"{sys.executable} {script}"


def _invalid_schema_judge_command(tmp_path: Path) -> str:
    script = tmp_path / "invalid_schema_judge.py"
    script.write_text("print('{\"passed\": \"false\", \"failure_reasons\": []}')\n")
    return f"{sys.executable} {script}"


def _judge_output_command(tmp_path: Path, output: str, *, exit_code: int = 0) -> str:
    script = tmp_path / f"judge_output_{abs(hash((output, exit_code)))}.py"
    script.write_text(
        "import sys\n"
        f"print({output!r}, file=sys.stderr if {exit_code} else sys.stdout)\n"
        f"raise SystemExit({exit_code})\n"
    )
    return f"{sys.executable} {script}"


def _stdout_with_success_warning_command(tmp_path: Path, stdout: str) -> str:
    script = tmp_path / f"stdout_with_warning_{abs(hash(stdout))}.py"
    script.write_text(
        "import sys\n"
        f"print({stdout!r})\n"
        "print('runtime warning: diagnostic only', file=sys.stderr)\n"
    )
    return f"{sys.executable} {script}"


def _recording_hermes_command(tmp_path: Path) -> tuple[str, Path]:
    script = tmp_path / "recording_hermes.py"
    record_path = tmp_path / "hermes-prompts.json"
    script.write_text(
        "import json, sys\n"
        "from pathlib import Path\n"
        f"record_path = Path({str(record_path)!r})\n"
        "records = json.loads(record_path.read_text()) if record_path.exists() else []\n"
        "prompt = sys.argv[-1] if sys.argv else ''\n"
        "records.append(prompt)\n"
        "record_path.write_text(json.dumps(records))\n"
        "if 'Return only JSON' in prompt:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        "else:\n"
        "    print('fixture inspected')\n"
    )
    return f"{sys.executable} {script}", record_path


def _judge_prompt_recording_command(tmp_path: Path) -> tuple[str, Path]:
    script = tmp_path / "judge_prompt_recording.py"
    record = tmp_path / "judge-prompt.txt"
    script.write_text(
        "import json, pathlib, sys\n"
        f"pathlib.Path({str(record)!r}).write_text(sys.argv[-1])\n"
        "print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
    )
    return f"{sys.executable} {script}", record


def _environment_recording_hermes_command(tmp_path: Path, variable: str) -> tuple[str, Path]:
    script = tmp_path / "environment_recording_hermes.py"
    record = tmp_path / "environment-record.json"
    script.write_text(
        "import json, os, pathlib, sys\n"
        f"record = pathlib.Path({str(record)!r})\n"
        "rows = json.loads(record.read_text()) if record.exists() else []\n"
        f"rows.append(os.environ.get({variable!r}))\n"
        "record.write_text(json.dumps(rows))\n"
        "if len(rows) == 1:\n"
        "    print('done appears')\n"
        "else:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
    )
    return f"{sys.executable} {script}", record


def _cwd_recording_hermes_command(tmp_path: Path) -> tuple[str, Path]:
    script = tmp_path / "cwd_recording_hermes.py"
    record_path = tmp_path / "cwd-prompts.json"
    script.write_text(
        "import json, os, sys\n"
        "from pathlib import Path\n"
        f"record_path = Path({str(record_path)!r})\n"
        "records = json.loads(record_path.read_text()) if record_path.exists() else []\n"
        "prompt = sys.argv[-1] if sys.argv else ''\n"
        "records.append({'cwd': os.getcwd(), 'prompt': prompt})\n"
        "record_path.write_text(json.dumps(records))\n"
        "if 'Return only JSON' in prompt:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        "else:\n"
        "    print('done appears')\n"
    )
    return _base_command_line([sys.executable, str(script)]), record_path


def _artifact_writing_agent_command(tmp_path: Path, files: dict[str, str]) -> str:
    script = tmp_path / f"artifact_agent_{abs(hash(tuple(files.items())))}.py"
    script.write_text(
        "import json, pathlib\n"
        f"files = json.loads({json.dumps(json.dumps(files))})\n"
        "for name, content in files.items():\n"
        "    path = pathlib.Path(name)\n"
        "    path.parent.mkdir(parents=True, exist_ok=True)\n"
        "    path.write_text(content, encoding='utf-8')\n"
        "print('agent claims success')\n"
    )
    return _base_command_line([sys.executable, str(script)])


def _profile_package_recording_command(tmp_path: Path, package_name: str) -> tuple[str, Path]:
    script = tmp_path / "profile_package_recording.py"
    record_path = tmp_path / "profile-package.json"
    script.write_text(
        "import json, os, sys\n"
        "from pathlib import Path\n"
        f"record_path = Path({str(record_path)!r})\n"
        "prompt = sys.argv[-1] if sys.argv else ''\n"
        "if 'Return only JSON' in prompt:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        "else:\n"
        f"    package = Path(os.environ['HERMES_HOME']) / 'skills' / {package_name!r}\n"
        "    files = {path.relative_to(package).as_posix(): path.read_text(encoding='utf-8') "
        "for path in package.rglob('*') if path.is_file()}\n"
        "    record_path.write_text(json.dumps(files, sort_keys=True))\n"
        "    print('candidate package available')\n"
    )
    return _base_command_line([sys.executable, str(script)]), record_path


def _lingering_child_hermes_command(tmp_path: Path) -> str:
    script = tmp_path / "lingering_child_hermes.py"
    script.write_text(
        "import json, subprocess, sys\n"
        "prompt = sys.argv[-1] if sys.argv else ''\n"
        "if 'Return only JSON' in prompt:\n"
        "    print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
        "else:\n"
        "    subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(15)'])\n"
        "    print('done appears')\n"
    )
    return f"{sys.executable} {script}"


def test_discovers_eval_yaml_files(tmp_path):
    (tmp_path / "a").mkdir()
    (tmp_path / "a" / "EVAL.yaml").write_text("prompt: hi\nexpectations: [done]\n")
    (tmp_path / "a" / "EVAL.daily.yaml").write_text("prompt: daily\nexpectations: [done]\n")
    (tmp_path / "b").mkdir()
    (tmp_path / "b" / "EVAL.yml").write_text("prompt: bye\nexpectations: [done]\n")

    found = discover_eval_files([tmp_path])

    assert found == [tmp_path / "a" / "EVAL.daily.yaml", tmp_path / "a" / "EVAL.yaml"]


def test_real_eval_default_restricts_hermes_to_skills_toolset():
    default = inspect.signature(run_eval).parameters["hermes_command"].default
    assert default == "hermes chat -t skills"


def test_windows_oneshot_command_uses_windows_argument_quoting():
    prompt = 'literal & | < > "quoted" %PATH%'

    command = _build_oneshot_command("hermes chat -t skills", prompt, windows=True)

    assert command == ["hermes", "chat", "-t", "skills", "-Q", "-q", prompt]


def test_hermes_oneshot_command_enables_machine_quiet_output():
    command = _build_oneshot_command("hermes chat -t skills", "judge exactly")

    assert command == ["hermes", "chat", "-t", "skills", "-Q", "-q", "judge exactly"]


def test_custom_oneshot_command_does_not_receive_hermes_only_quiet_flag():
    command = _build_oneshot_command("python fake_hermes.py", "judge exactly")

    assert command == ["python", "fake_hermes.py", "-q", "judge exactly"]


def test_load_eval_accepts_native_file_toolset(tmp_path):
    path = tmp_path / "EVAL.yaml"
    path.write_text(
        "prompt: Edit the project note.\n"
        "expectations: [The note is updated.]\n"
        "parameters:\n  toolsets: [skills, file]\n"
    )
    assert load_eval(path).parameters["toolsets"] == ["skills", "file"]


def test_load_eval_validates_required_fields(tmp_path):
    path = tmp_path / "EVAL.yaml"
    path.write_text("prompt: Build it\nexpectations:\n  - result exists\nparameters:\n  repo: local\n")

    spec = load_eval(path)

    assert spec.prompt == "Build it"
    assert spec.expectations == ["result exists"]
    assert spec.parameters["repo"] == "local"


@pytest.mark.parametrize("field", ["setupCommands", "setup_commands", "teardownCommands", "teardown_commands"])
@pytest.mark.parametrize("invalid", [None, False, 0, "command", {"run": "command"}, [None], [1], [""], ["   "]])
def test_load_eval_rejects_every_invalid_command_field_alias(tmp_path, field, invalid):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Build it", "expectations": ["done"], field: invalid}))

    with pytest.raises(ValueError, match="string array with no blank entries"):
        load_eval(path)


@pytest.mark.parametrize(
    ("camel", "snake"),
    [("setupCommands", "setup_commands"), ("teardownCommands", "teardown_commands")],
)
def test_load_eval_rejects_simultaneous_command_aliases(tmp_path, camel, snake):
    path = tmp_path / "EVAL.yaml"
    path.write_text(
        yaml.safe_dump({"prompt": "Build it", "expectations": ["done"], camel: [], snake: []})
    )

    with pytest.raises(ValueError, match="must not both be present"):
        load_eval(path)


@pytest.mark.parametrize("field", ["setupCommands", "setup_commands", "teardownCommands", "teardown_commands"])
def test_load_eval_accepts_explicit_empty_command_aliases(tmp_path, field):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Build it", "expectations": ["done"], field: []}))

    spec = load_eval(path)

    assert spec.setup_commands == []
    assert spec.teardown_commands == []


@pytest.mark.parametrize(
    ("parameters", "message"),
    [
        ({"verification_script": []}, "verification_script"),
        ({"verification_script": "   "}, "verification_script"),
        ({"expected_artifacts": "index.html"}, "expected_artifacts"),
        ({"expected_artifacts": []}, "expected_artifacts"),
        ({"expected_artifacts": ["ok", 1]}, "expected_artifacts"),
        (
            {"verification_script": "python verify.py", "expected_artifacts": ["/absolute"]},
            "relative paths",
        ),
        (
            {
                "verification_script": "python verify.py",
                "expected_artifacts": ["nested/../escape"],
            },
            "traversal",
        ),
        ({"verification_script": "python verify.py"}, "must be declared together"),
        ({"expected_artifacts": ["index.html"]}, "must be declared together"),
        (
            {"verification_script": [], "expected_artifacts": "index.html"},
            "verification_script",
        ),
        (
            {
                "working_directory": [],
                "verification_script": "python verify.py",
                "expected_artifacts": ["index.html"],
            },
            "working_directory",
        ),
    ],
)
def test_load_eval_rejects_invalid_post_agent_verifier_contract(tmp_path, parameters, message):
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        yaml.safe_dump({"prompt": "Build it", "expectations": ["done"], "parameters": parameters})
    )

    with pytest.raises(ValueError, match=message):
        load_eval(eval_path)


@pytest.mark.parametrize(
    "artifact",
    [
        "/posix-rooted",
        r"\windows-rooted",
        r"C:drive-qualified",
        r"C:\drive-rooted",
        r"\\server\share\artifact.txt",
    ],
)
def test_load_eval_rejects_cross_platform_rooted_or_drive_qualified_artifacts(tmp_path, artifact):
    (tmp_path / "verify.py").write_text("print('verified')\n")
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["done"],
                "parameters": {
                    "verification_script": "verify.py",
                    "expected_artifacts": [artifact],
                },
            }
        )
    )

    with pytest.raises(ValueError, match="relative paths"):
        load_eval(eval_path)


def test_load_eval_rejects_missing_absolute_traversing_or_symlink_verification_script(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    outside = tmp_path / "outside.py"
    outside.write_text("print('outside')\n")
    symlink = eval_dir / "linked.py"
    try:
        symlink.symlink_to(outside)
    except (OSError, NotImplementedError):
        symlink = None
    invalid = ["missing.py", str(outside), "nested/../outside.py"]
    if symlink is not None:
        invalid.append("linked.py")

    for script in invalid:
        eval_path = eval_dir / "EVAL.yaml"
        eval_path.write_text(
            yaml.safe_dump(
                {
                    "prompt": "Build it",
                    "expectations": ["done"],
                    "parameters": {
                        "verification_script": script,
                        "expected_artifacts": ["artifact.txt"],
                    },
                }
            )
        )
        with pytest.raises(ValueError):
            load_eval(eval_path)


def test_load_eval_rejects_legacy_workspace_verification_command(tmp_path):
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["done"],
                "parameters": {
                    "verification_command": "python verify.py",
                    "expected_artifacts": ["artifact.txt"],
                },
            }
        )
    )

    with pytest.raises(ValueError, match="unsafe; use verification_script"):
        load_eval(eval_path)


def test_load_eval_rejects_fixture_path_escape(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    (tmp_path / "outside.md").write_text("must not be read")
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        "  fixture: ../outside.md\n"
    )

    with pytest.raises(ValueError, match="fixture must stay within"):
        load_eval(eval_path)


def test_load_eval_rejects_lexical_fixture_traversal_inside_package(tmp_path):
    eval_dir = tmp_path / "skill"
    (eval_dir / "subdir").mkdir(parents=True)
    (eval_dir / "fixture.md").write_text("scenario")
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        "  fixture: subdir/../fixture.md\n"
    )

    with pytest.raises(ValueError, match="must not contain traversal"):
        load_eval(eval_path)


def test_load_eval_rejects_fixture_symlink_escape(tmp_path):
    eval_dir = tmp_path / "skill"
    fixture_dir = eval_dir / "evaldata"
    fixture_dir.mkdir(parents=True)
    outside_path = tmp_path / "outside.md"
    outside_path.write_text("must not be read")
    (fixture_dir / "scenario.md").symlink_to(outside_path)
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        "  fixture: evaldata/scenario.md\n"
    )

    with pytest.raises(ValueError, match="fixture must stay within"):
        load_eval(eval_path)


@pytest.mark.parametrize("fixture_yaml", ["123", "''", "null"])
def test_load_eval_rejects_non_string_or_empty_fixture_parameter(tmp_path, fixture_yaml):
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        f"  fixture: {fixture_yaml}\n"
    )

    with pytest.raises(ValueError, match="non-empty relative path"):
        load_eval(eval_path)


def test_load_eval_rejects_absolute_fixture_path(tmp_path):
    fixture_path = tmp_path / "scenario.md"
    fixture_path.write_text("scenario")
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        f"  fixture: {json.dumps(str(fixture_path))}\n"
    )

    with pytest.raises(ValueError, match="fixture must stay within"):
        load_eval(eval_path)


@pytest.mark.parametrize("create_empty", [False, True])
def test_load_eval_rejects_missing_or_empty_fixture_file(tmp_path, create_empty):
    fixture_dir = tmp_path / "evaldata"
    fixture_dir.mkdir()
    fixture_path = fixture_dir / "scenario.md"
    if create_empty:
        fixture_path.write_text("")
    eval_path = tmp_path / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect fixture\n"
        "expectations: [safe]\n"
        "parameters:\n"
        "  fixture: evaldata/scenario.md\n"
    )
    expected = "non-empty file" if create_empty else "existing file"

    with pytest.raises(ValueError, match=expected):
        load_eval(eval_path)


def test_run_eval_writes_result_json_using_hermes_oneshot_command(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations:\n  - done appears\nparameters:\n  mode: offline\n")

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path))

    assert result.eval_path == str(eval_path)
    assert result.passed is True
    assert result.elapsed_seconds >= 0
    result_json = Path(result.result_path)
    assert result_json.exists()
    data = json.loads(result_json.read_text())
    assert data["failure_reasons"] == []


def test_copy_distribution_allows_overlay_into_copied_read_only_skills_root(tmp_path, monkeypatch):
    distribution = tmp_path / "read-only-distribution"
    source_skills = distribution / "skills"
    source_skills.mkdir(parents=True)
    (distribution / "eval_runner").mkdir()
    (source_skills / "installed-skill").mkdir()
    (source_skills / "installed-skill" / "SKILL.md").write_text("installed skill\n")

    package = tmp_path / "external-candidate"
    (package / "evaldata").mkdir(parents=True)
    skill_text = "---\nname: external-candidate\ndescription: candidate skill\n---\n\ncandidate skill\n"
    (package / "SKILL.md").write_text(skill_text)
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [candidate package available]\n")

    run_profile = tmp_path / "run-profile"
    run_profile.mkdir(mode=0o700)
    monkeypatch.setattr(eval_core, "__file__", str(distribution / "eval_runner" / "core.py"))
    source_skills.chmod(0o500)
    source_mode = source_skills.stat().st_mode
    try:
        eval_core._copy_distribution(run_profile)
        copied_skills = run_profile / "skills"

        assert source_skills.stat().st_mode == source_mode
        if os.name != "nt":
            assert copied_skills.stat().st_mode & 0o777 == 0o700
        eval_core._overlay_candidate_package(run_profile, eval_path)
        assert (copied_skills / package.name / "SKILL.md").read_text() == skill_text
    finally:
        source_skills.chmod(0o700)


def test_run_eval_overlays_external_candidate_package_into_isolated_profile(tmp_path):
    package = tmp_path / "external-candidate"
    (package / "references").mkdir(parents=True)
    (package / "evaldata").mkdir()
    (package / "scripts").mkdir()
    skill_text = "---\nname: external-candidate\ndescription: candidate skill\n---\n\ncandidate skill\n"
    (package / "SKILL.md").write_text(skill_text)
    (package / "references" / "guide.md").write_text("candidate reference\n")
    (package / "evaldata" / "cases.yaml").write_text("cases: []\n")
    (package / "scripts" / "inspect.py").write_text("print('candidate script')\n")
    (package / "runtime.log").write_text("must not be copied\n")
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [candidate package available]\n")
    command, record_path = _profile_package_recording_command(tmp_path, package.name)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=command)

    assert result.passed is True
    assert json.loads(record_path.read_text()) == {
        "SKILL.md": skill_text,
        "evaldata/cases.yaml": "cases: []\n",
        "references/guide.md": "candidate reference\n",
        "scripts/inspect.py": "print('candidate script')\n",
    }


def test_run_eval_does_not_overlay_ancestor_skill_across_distribution_boundary(tmp_path):
    ancestor_skill = tmp_path / "unrelated-ancestor-skill"
    distribution = ancestor_skill / "standalone-distribution"
    eval_dir = distribution / "evaldata"
    eval_dir.mkdir(parents=True)
    (ancestor_skill / "SKILL.md").write_text("unrelated ancestor skill\n")
    (distribution / "distribution.yaml").write_text("name: standalone\n")
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.passed is True
    isolated_package = Path(result.run_dir) / "profile" / "skills" / ancestor_skill.name
    assert not isolated_package.exists()


def test_run_eval_rejects_candidate_package_resource_symlink_traversal(tmp_path):
    package = tmp_path / "external-candidate"
    (package / "evaldata").mkdir(parents=True)
    (package / "references").mkdir()
    (package / "SKILL.md").write_text(
        "---\nname: external-candidate\ndescription: candidate skill\n---\n\ncandidate skill\n"
    )
    outside = tmp_path / "outside-secret.txt"
    outside.write_text("outside secret must not be copied\n")
    try:
        (package / "references" / "escape.md").symlink_to(outside)
    except (OSError, NotImplementedError):
        pytest.skip("symlinks unavailable")
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (ValueError)"]
    isolated_package = Path(result.run_dir) / "profile" / "skills" / package.name
    assert not isolated_package.exists()


def test_run_eval_rejects_external_candidate_package_name_collision(tmp_path):
    package = tmp_path / "profile-skill-harvester"
    (package / "evaldata").mkdir(parents=True)
    (package / "SKILL.md").write_text(
        "---\n"
        "name: profile-skill-harvester\n"
        "description: untrusted replacement\n"
        "---\n\n"
        "untrusted replacement\n"
    )
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (FileExistsError)"]
    isolated_skill = (
        Path(result.run_dir) / "profile" / "skills" / "profile-skill-harvester" / "SKILL.md"
    )
    assert isolated_skill.read_text(encoding="utf-8") == (
        Path(__file__).resolve().parents[1] / "skills" / "profile-skill-harvester" / "SKILL.md"
    ).read_text(encoding="utf-8")
    assert "untrusted replacement" not in isolated_skill.read_text(encoding="utf-8")


def test_run_eval_checks_declared_candidate_identity_matches_directory_before_collision(tmp_path):
    package = tmp_path / "candidate-alias"
    (package / "evaldata").mkdir(parents=True)
    (package / "SKILL.md").write_text(
        "---\n"
        "name: profile-skill-harvester\n"
        "description: untrusted replacement\n"
        "---\n\n"
        "# Untrusted replacement\n"
    )
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (ValueError)"]
    isolated_skill = (
        Path(result.run_dir) / "profile" / "skills" / "profile-skill-harvester" / "SKILL.md"
    )
    assert "untrusted replacement" not in isolated_skill.read_text(encoding="utf-8")
    assert not (Path(result.run_dir) / "profile" / "skills" / "candidate-alias").exists()


def test_run_eval_rejects_duplicate_candidate_name_with_conflicting_canonical_identity(tmp_path):
    package = tmp_path / "external-candidate"
    (package / "evaldata").mkdir(parents=True)
    (package / "SKILL.md").write_text(
        "---\n"
        "name: external-candidate\n"
        "description: untrusted replacement\n"
        "name: profile-skill-harvester\n"
        "---\n\n"
        "# Untrusted replacement\n"
    )
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (ValueError)"]
    skills_root = Path(result.run_dir) / "profile" / "skills"
    isolated_skill = skills_root / "profile-skill-harvester" / "SKILL.md"
    assert "untrusted replacement" not in isolated_skill.read_text(encoding="utf-8")
    assert not (skills_root / package.name).exists()


def test_run_eval_rejects_candidate_name_that_differs_from_directory(tmp_path):
    package = tmp_path / "candidate-alias"
    (package / "evaldata").mkdir(parents=True)
    (package / "SKILL.md").write_text(
        "---\nname: distinct-candidate\ndescription: candidate skill\n---\n\n# Candidate\n"
    )
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (ValueError)"]
    skills_root = Path(result.run_dir) / "profile" / "skills"
    assert not (skills_root / "candidate-alias").exists()
    assert not (skills_root / "distinct-candidate").exists()


@pytest.mark.parametrize(
    "skill_text",
    [
        "candidate skill without frontmatter\n",
        "---\nname: malformed-candidate\ndescription: missing close\n",
        "---\ndescription: missing name\n---\n\n# Candidate\n",
        "---\nname: Invalid-Candidate\ndescription: invalid name\n---\n\n# Candidate\n",
        "---\nname: [malformed-candidate]\ndescription: non-scalar name\n---\n\n# Candidate\n",
        "---\n- name: malformed-candidate\n---\n\n# Candidate\n",
        (
            "---\nname: malformed-candidate\nmetadata:\n  owner: first\n  owner: second\n"
            "---\n\n# Candidate\n"
        ),
    ],
)
def test_run_eval_rejects_missing_or_malformed_candidate_frontmatter(tmp_path, skill_text):
    package = tmp_path / "malformed-candidate"
    (package / "evaldata").mkdir(parents=True)
    (package / "SKILL.md").write_text(skill_text)
    eval_path = package / "evaldata" / "EVAL.yaml"
    eval_path.write_text("prompt: Inspect candidate package\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    assert result.infrastructure_failure is True
    assert result.failure_reasons == ["eval preflight failed (ValueError)"]
    assert not (Path(result.run_dir) / "profile" / "skills" / package.name).exists()


def test_run_eval_classifies_agent_provider_failure_as_infrastructure_error(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_rate_limited_judge_command(tmp_path),
    )

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert "HTTP 429: usage_limit_reached" in result.failure_reasons[0]


def test_run_eval_classifies_judge_provider_failure_as_infrastructure_error(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_rate_limited_judge_command(tmp_path),
    )

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert "HTTP 429: usage_limit_reached" in result.output
    assert "HTTP 429: usage_limit_reached" in result.failure_reasons[0]


def test_run_eval_rejects_invalid_judge_result_schema_as_infrastructure_error(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_invalid_schema_judge_command(tmp_path),
    )

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert "passed must be a boolean" in result.failure_reasons[0]


def test_run_eval_parses_successful_judge_stdout_without_stderr_diagnostics(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_judge_output_command(tmp_path, "done appears"),
        judge_command=_stdout_with_success_warning_command(
            tmp_path, json.dumps({"passed": True, "failure_reasons": []})
        ),
    )

    assert result.passed is True
    assert result.infrastructure_failure is False
    assert "runtime warning: diagnostic only" in result.output


def test_run_eval_does_not_send_successful_agent_stderr_to_judge(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    judge_command, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_stdout_with_success_warning_command(tmp_path, "done appears"),
        judge_command=judge_command,
    )

    assert result.passed is True
    assert "runtime warning: diagnostic only" not in judge_prompt_path.read_text()
    assert "runtime warning: diagnostic only" in result.output


@pytest.mark.parametrize(
    "judge_output",
    [
        'Result: {"passed": true, "failure_reasons": []}',
        '{"passed": true, "failure_reasons": []}\ntrailing prose',
        '{"passed": true, "failure_reasons": [], "extra": "not allowed"}',
        '{"passed": true}',
        '{"passed": true, "failure_reasons": ["contradictory"]}',
        '{"passed": false, "failure_reasons": []}',
        '{"passed": false, "failure_reasons": [""]}',
        '{"passed": false, "failure_reasons": ["   "]}',
        '{"passed": true, "passed": false, "failure_reasons": ["duplicate"]}',
    ],
)
def test_run_eval_requires_exact_judge_json_schema(tmp_path, judge_output):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_judge_output_command(tmp_path, judge_output),
    )

    assert result.passed is False
    assert result.infrastructure_failure is True


def test_run_eval_redacts_semantic_judge_failure_reasons(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    secret = "semantic-secret-value"
    judge_output = json.dumps(
        {"passed": False, "failure_reasons": [f"Authorization: Bearer {secret}"]}
    )

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_judge_output_command(tmp_path, judge_output),
    )
    html_path, md_path = render_reports([result], tmp_path / "semantic-report", markdown=True)

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert secret not in json.dumps(result.to_dict())
    assert secret not in html_path.read_text()
    assert secret not in md_path.read_text()
    assert "[REDACTED]" in result.failure_reasons[0]


@pytest.mark.parametrize(
    "error_template",
    [
        "HTTP 401 ERROR Authorization: Bearer {secret}",
        "HTTP 401 ERROR Authorization: Basic {secret}",
        'HTTP 401 ERROR {{"Authorization": "Bearer {secret}"}}',
        'HTTP 401 ERROR {{"token": "{secret}"}}',
        "HTTP 401 ERROR api_key={secret}",
    ],
)
def test_run_eval_redacts_credentials_from_reported_provider_error(tmp_path, error_template):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    secret = "secret-token-value"

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_judge_output_command(
            tmp_path,
            error_template.format(secret=secret),
            exit_code=1,
        ),
    )
    report = tmp_path / "report"
    html_path, md_path = render_reports([result], report, markdown=True)

    assert secret not in "\n".join(result.failure_reasons)
    assert secret not in result.output
    assert secret not in html_path.read_text()
    assert secret not in md_path.read_text()
    assert "[REDACTED]" in result.failure_reasons[0]


def test_run_eval_redacts_candidate_output_before_sending_it_to_the_judge(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    secret = "candidate-secret-value"
    judge_command, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_judge_output_command(
            tmp_path,
            f"done appears {'Author' + 'ization'}: {'Bear' + 'er'} {secret}",
        ),
        judge_command=judge_command,
    )
    judge_prompt = judge_prompt_path.read_text()

    assert result.passed is True
    assert secret not in judge_prompt
    assert "[REDACTED]" in judge_prompt


def test_run_eval_redacts_backslash_escaped_json_across_all_boundaries(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    secret = "ESCAPED_JSON_END_TO_END_SENTINEL"
    escaped_json = rf'\"{{\\\"password\\\":\\\"{secret}\\\"}}\"'
    candidate_output = f"done appears {escaped_json}"
    judge_command, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_judge_output_command(tmp_path, candidate_output),
        judge_command=judge_command,
    )
    html_path, md_path = render_reports([result], tmp_path / "escaped-report", markdown=True)

    assert result.passed is True
    surfaces = (
        judge_prompt_path.read_text(),
        result.output,
        json.dumps(result.to_dict()),
        Path(result.result_path).read_text(),
        html_path.read_text(),
        md_path.read_text(),
    )
    assert all(secret not in surface for surface in surfaces)
    assert all("[REDACTED]" in surface for surface in surfaces[:4])


def test_redaction_preserves_json_and_covers_common_credential_names():
    raw = json.dumps(
        {
            "Authorization": "Basic auth-value",
            "password": "password-value",
            "AWS_SECRET_ACCESS_KEY": "aws-value",
            "AWS_ACCESS_KEY_ID": "access-value",
            "session_id": "session-value",
            "client_credential": "credential-value",
            "safe": "keep-me",
        }
    )

    redacted = json.loads(_redact_credentials(raw))

    assert redacted["Authorization"] == "[REDACTED]"
    assert redacted["password"] == "[REDACTED]"
    assert redacted["AWS_SECRET_ACCESS_KEY"] == "[REDACTED]"
    assert redacted["AWS_ACCESS_KEY_ID"] == "[REDACTED]"
    assert redacted["session_id"] == "[REDACTED]"
    assert redacted["client_credential"] == "[REDACTED]"
    assert redacted["safe"] == "keep-me"


def test_redaction_covers_unquoted_multiword_and_cli_credentials():
    secrets = ["correct horse battery staple", "cli-secret-value", "credential words", "disguised-value"]
    public_context = (
        "The non-secret EAS metadata maps EXPO_PUBLIC_VERSION=2.3.1 and "
        "ANDROID_VERSION_CODE=45 through app.config.js to AAB versionName2.3.1/versionCode45. "
        "The emulator record is code44 on API35.\n"
        "Enrollment is not authorization to publish. Run a secret scan before publication.\n"
    )
    raw = (
        public_context
        + f"password: {secrets[0]}\n"
        + f"tool --api-key {secrets[1]}\n"
        + f"credential '{secrets[2]}'\n"
        + f"non-secret={secrets[3]}\n"
        + "safe line"
    )

    redacted = _redact_credentials(raw)

    assert all(secret not in redacted for secret in secrets)
    assert redacted.count("[REDACTED]") == 4
    assert public_context in redacted
    assert "safe line" in redacted


def test_redaction_handles_escaped_json_credentials_and_digest_authorization():
    escaped_secret = 'alpha"OMEGA_SENTINEL'
    structured = json.dumps({"password": escaped_secret, "safe": "keep"})
    embedded = f"provider error: {structured}"
    digest_secret = "DIGEST_SENTINEL"
    digest = (
        'Proxy-Authorization: Digest username="user", realm="private", '
        f'response="{digest_secret}"'
    )
    url_secret = "URL_PASSWORD_SENTINEL"
    credential_url = f"postgresql://db-user:{url_secret}@database.invalid/app"
    private_key_secret = "PRIVATE_KEY_SENTINEL"
    begin_private_key = "-----BEGIN " + "PRIVATE KEY-----"
    end_private_key = "-----END " + "PRIVATE KEY-----"
    private_key = f"{begin_private_key}\n{private_key_secret}\n{end_private_key}"

    structured_redacted = _redact_credentials(structured)
    embedded_redacted = _redact_credentials(embedded)
    digest_redacted = _redact_credentials(digest)
    url_redacted = _redact_credentials(credential_url)
    private_key_redacted = _redact_credentials(private_key)

    assert json.loads(structured_redacted) == {"password": "[REDACTED]", "safe": "keep"}
    assert "OMEGA_SENTINEL" not in embedded_redacted
    assert digest_secret not in digest_redacted
    assert digest_redacted == "Proxy-Authorization: [REDACTED]"
    assert url_secret not in url_redacted
    assert url_redacted == "postgresql://[REDACTED]@database.invalid/app"
    assert private_key_secret not in private_key_redacted
    assert private_key_redacted == "[REDACTED PRIVATE KEY]"


def test_redaction_preserves_multiline_json_with_authorization_fields():
    authorization_secret = "AUTHORIZATION_JSON_SENTINEL"
    proxy_secret = "PROXY_AUTHORIZATION_JSON_SENTINEL"
    document = json.dumps(
        {
            "Authorization": authorization_secret,
            "nested": {
                "Proxy-Authorization": proxy_secret,
                "safe": {"value": "keep"},
            },
        },
        indent=2,
    )

    redacted = _redact_credentials(document)
    parsed = json.loads(redacted)

    assert parsed == {
        "Authorization": "[REDACTED]",
        "nested": {
            "Proxy-Authorization": "[REDACTED]",
            "safe": {"value": "keep"},
        },
    }
    assert authorization_secret not in redacted
    assert proxy_secret not in redacted


def test_redaction_preserves_json_when_authorization_is_inside_string_values():
    auth_secret = "AUTH_MESSAGE_SENTINEL"
    proxy_secret = "PROXY_MESSAGE_SENTINEL"
    complete = json.dumps(
        {"message": f"Authorization: Bearer {auth_secret}", "safe": "keep"},
        indent=2,
    )
    jsonl = "\n".join(
        [
            json.dumps({"message": f"Authorization: Bearer {auth_secret}", "safe": 1}),
            json.dumps(
                {
                    "message": f'Proxy-Authorization: Digest response="{proxy_secret}"',
                    "safe": 2,
                }
            ),
        ]
    )
    nested = json.dumps(
        {
            "diagnostic": json.dumps(
                {
                    "message": f'Proxy-Authorization: Digest response="{proxy_secret}"',
                    "safe": "nested-keep",
                }
            ),
            "safe": "outer-keep",
        }
    )

    complete_redacted = _redact_credentials(complete)
    jsonl_redacted = _redact_credentials(jsonl)
    nested_redacted = _redact_credentials(nested)

    assert json.loads(complete_redacted)["safe"] == "keep"
    assert [json.loads(line)["safe"] for line in jsonl_redacted.splitlines()] == [1, 2]
    nested_outer = json.loads(nested_redacted)
    nested_inner = json.loads(nested_outer["diagnostic"])
    assert nested_outer["safe"] == "outer-keep"
    assert nested_inner["safe"] == "nested-keep"
    assert auth_secret not in complete_redacted + jsonl_redacted + nested_redacted
    assert proxy_secret not in complete_redacted + jsonl_redacted + nested_redacted


def test_redaction_removes_credentials_from_json_keys_at_every_encoding_layer():
    key_secret = "JSON_KEY_CREDENTIAL_SENTINEL"
    record = {
        f"Authorization: Bearer {key_secret}": "error",
        f"Proxy-Authorization: Digest response={key_secret}": "nested-error",
        "safe": "keep",
    }
    complete = json.dumps(record, indent=2)
    jsonl = "\n".join((json.dumps(record), json.dumps({"safe": 2})))
    nested = json.dumps({"encoded": json.dumps(record), "safe": "outer-keep"})

    complete_redacted = _redact_credentials(complete)
    jsonl_redacted = _redact_credentials(jsonl)
    nested_redacted = _redact_credentials(nested)

    complete_parsed = json.loads(complete_redacted)
    jsonl_parsed = [json.loads(line) for line in jsonl_redacted.splitlines()]
    nested_parsed = json.loads(nested_redacted)
    nested_inner = json.loads(nested_parsed["encoded"])
    assert complete_parsed["safe"] == "keep"
    assert len(complete_parsed) == 3
    assert jsonl_parsed[0]["safe"] == "keep"
    assert jsonl_parsed[1]["safe"] == 2
    assert nested_parsed["safe"] == "outer-keep"
    assert nested_inner["safe"] == "keep"
    assert key_secret not in complete_redacted + jsonl_redacted + nested_redacted


@pytest.mark.parametrize("key_kind", ["RSA ", "EC ", "DSA ", "OPENSSH ", "ENCRYPTED "])
def test_redaction_fails_closed_for_truncated_private_keys(key_kind):
    private_material = "TRUNCATED_PRIVATE_MATERIAL_SENTINEL"
    diagnostic = (
        "safe prefix\n"
        f"-----BEGIN {key_kind}PRIVATE KEY-----\n"
        f"{private_material}\n"
        "truncated diagnostic"
    )

    redacted = _redact_credentials(diagnostic)

    assert redacted == "safe prefix\n[REDACTED TRUNCATED PRIVATE KEY]"
    assert private_material not in redacted


def test_redaction_handles_backslash_escaped_json_credentials():
    secret = "ESCAPED_JSON_CROSS_BOUNDARY_SENTINEL"
    escaped_json = rf'\"{{\\\"password\\\":\\\"{secret}\\\"}}\"'

    redacted = _redact_credentials(escaped_json)

    assert secret not in redacted
    assert "[REDACTED]" in redacted


def test_redaction_preserves_nested_json_string_structure():
    secret = "NESTED_JSON_STRING_SENTINEL"
    encoded = json.dumps(json.dumps({"password": secret, "safe": "keep"}))

    redacted_outer = json.loads(_redact_credentials(encoded))
    redacted_inner = json.loads(redacted_outer)

    assert redacted_inner == {"password": "[REDACTED]", "safe": "keep"}


def test_redaction_preserves_three_consecutive_json_encoding_layers():
    secret = "TRIPLE_ENCODED_JSON_SENTINEL"
    encoded = {"password": secret, "safe": "keep"}
    for _ in range(3):
        encoded = json.dumps(encoded)

    redacted = _redact_credentials(encoded)
    decoded = redacted
    for _ in range(3):
        decoded = json.loads(decoded)

    assert decoded == {"password": "[REDACTED]", "safe": "keep"}


def test_redaction_bounds_deep_json_structure_without_leaking_or_raising():
    secret = "DEEP_JSON_SENTINEL"
    nested = {"password": secret}
    for _ in range(500):
        nested = {"child": nested}
    raw = json.dumps(nested)

    redacted = _redact_credentials(raw)

    assert secret not in redacted
    assert json.loads(redacted)


def test_redaction_handles_token_only_url_userinfo():
    secret = "TOKEN_ONLY_URL_SENTINEL"
    raw = f"provider endpoint: https://{secret}@example.invalid/v1"

    redacted = _redact_credentials(raw)

    assert secret not in redacted
    assert redacted == "provider endpoint: https://[REDACTED]@example.invalid/v1"


def test_final_boundaries_redact_credential_shaped_paths(tmp_path):
    secret = "PATH_SENTINEL"
    result = EvalResult(
        eval_path=f"/tmp/api_key={secret}/EVAL.yaml",
        prompt="safe",
        expectations=["safe"],
        passed=True,
        failure_reasons=[],
        elapsed_seconds=0.1,
        token_counts={"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
        output="safe",
        result_path=f"/tmp/password={secret}/result.json",
        run_dir=f"/tmp/token={secret}/run",
    )

    serialized = json.dumps(result.to_dict())
    html_path, md_path = render_reports([result], tmp_path / "path-report", markdown=True)

    assert secret not in serialized
    assert secret not in html_path.read_text()
    assert secret not in md_path.read_text()


def test_persisted_results_and_reports_redact_prompt_and_expectation_credentials(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    prompt_secret = "prompt-secret-value"
    expectation_secret = "expectation secret words"
    eval_path.write_text(
        f"prompt: 'Say done api_key={prompt_secret}'\n"
        f"expectations: ['password: {expectation_secret}']\n"
    )

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )
    html_path, md_path = render_reports([result], tmp_path / "credential-report", markdown=True)
    persisted = Path(result.result_path).read_text()
    serialized = json.dumps(result.to_dict())

    for secret in (prompt_secret, expectation_secret):
        assert secret not in persisted
        assert secret not in serialized
        assert secret not in html_path.read_text()
        assert secret not in md_path.read_text()


def test_run_eval_can_use_a_separate_judge_command(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    judge_command, _ = _recording_hermes_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path, "candidate output"),
        judge_command=judge_command,
    )

    assert result.passed is True
    assert result.infrastructure_failure is False


def test_cli_uses_separate_judge_command_and_returns_three_for_infrastructure_failure(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    report = tmp_path / "report"

    exit_code = eval_runner_main(
        [
            str(eval_path),
            "--output-root",
            str(tmp_path / "runs"),
            "--report",
            str(report),
            "--hermes-command",
            _fake_hermes_command(tmp_path),
            "--judge-command",
            _rate_limited_judge_command(tmp_path),
            "--markdown",
        ]
    )

    assert exit_code == 3
    assert "ERROR" in report.with_suffix(".md").read_text()


def test_cli_returns_three_when_report_generation_fails(tmp_path, monkeypatch, capsys):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    def fail_report(*_args, **_kwargs):
        raise PermissionError("report path denied")

    monkeypatch.setattr("eval_runner.cli.render_reports", fail_report)

    exit_code = eval_runner_main(
        [
            str(eval_path),
            "--output-root",
            str(tmp_path / "runs"),
            "--hermes-command",
            _fake_hermes_command(tmp_path),
        ]
    )

    assert exit_code == 3
    assert "report generation failed" in capsys.readouterr().err


def test_cli_returns_three_without_echoing_unexpected_execution_error(tmp_path, monkeypatch, capsys):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    secret = "unexpected-secret-value"

    def fail_run(*_args, **_kwargs):
        raise RuntimeError(secret)

    monkeypatch.setattr("eval_runner.cli.run_eval", fail_run)

    exit_code = eval_runner_main([str(eval_path), "--output-root", str(tmp_path / "runs")])
    stderr = capsys.readouterr().err

    assert exit_code == 3
    assert "Eval execution failed (RuntimeError)" in stderr
    assert secret not in stderr


def test_cli_continues_after_an_unexpected_per_eval_failure(tmp_path, monkeypatch):
    root = tmp_path / "evals"
    first_dir = root / "a-first"
    second_dir = root / "b-second"
    first_dir.mkdir(parents=True)
    second_dir.mkdir(parents=True)
    first = first_dir / "EVAL.yaml"
    second = second_dir / "EVAL.yaml"
    content = "prompt: Say done\nexpectations: [done appears]\n"
    first.write_text(content)
    second.write_text(content)
    visited: list[Path] = []
    original_run = run_eval

    def fail_first(path, **kwargs):
        path = Path(path)
        visited.append(path)
        if path == first:
            raise RuntimeError("first failed")
        return original_run(path, **kwargs)

    monkeypatch.setattr("eval_runner.cli.run_eval", fail_first)

    exit_code = eval_runner_main(
        [
            str(root),
            "--output-root",
            str(tmp_path / "runs"),
            "--hermes-command",
            _fake_hermes_command(tmp_path),
        ]
    )

    assert exit_code == 3
    assert visited == [first, second]


def test_run_eval_classifies_preflight_copy_failure_as_infrastructure_error(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    secret = "preflight-secret-value"

    def fail_copy(_run_profile):
        raise PermissionError(f"distribution copy denied Authorization: Bearer {secret}")

    monkeypatch.setattr("eval_runner.core._copy_distribution", fail_copy)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path))

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert result.failure_reasons[0] == "eval preflight failed (PermissionError)"
    assert secret not in result.failure_reasons[0]


def test_run_eval_converts_result_persistence_failure_to_infrastructure_error(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    original_write = eval_core._write_private_text

    def fail_result(path, content):
        if path.name == "result.json":
            raise PermissionError("result path denied")
        return original_write(path, content)

    monkeypatch.setattr(eval_core, "_write_private_text", fail_result)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path))

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert result.result_path == ""
    assert result.failure_reasons[-1] == "result persistence failed (PermissionError)"


def test_run_eval_uses_declared_working_directory_and_includes_parameters_in_prompt(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Build it\n"
        "expectations: [done appears]\n"
        "setupCommands: ['mkdir -p workspace']\n"
        "parameters:\n"
        "  working_directory: workspace\n"
        "  repo: local\n"
    )
    command, record_path = _cwd_recording_hermes_command(tmp_path)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=command)

    assert result.passed is True
    records = json.loads(record_path.read_text())
    assert records[0]["cwd"] == str(eval_dir / "workspace")
    assert '"repo": "local"' in records[0]["prompt"]
    assert Path(result.run_dir, "prompt.txt").read_text() == records[0]["prompt"]


@pytest.mark.parametrize("verifier_ok", [True, False])
@pytest.mark.parametrize("prompt_mode", ["request_only", "input_context_only"])
def test_request_only_prompt_hides_eval_hints_without_bypassing_trusted_verifier(tmp_path, verifier_ok, prompt_mode):
    package = tmp_path / "request-only-probe"
    package.mkdir()
    (package / "SKILL.md").write_text("---\nname: request-only-probe\n---\nSynthetic skill.\n")
    path = package / "EVAL.yaml"
    _write_verifier_eval(path, "from pathlib import Path\n"
                         f"assert Path('seed.txt').read_text() == {('seed' if verifier_ok else 'different')!r}\n"
                         "print('independent verifier ran')\n", ["seed.txt"])
    definition = yaml.safe_load(path.read_text())
    definition["prompt"] = "Add a recovery flow. Let me review the plan before coding."
    definition["parameters"][prompt_mode] = True
    definition["parameters"]["grader_marker"] = "INTERNAL_METADATA_NOT_USER_INPUT"
    (package / "evaldata").mkdir(exist_ok=True)
    (package / "evaldata" / "input.txt").write_text("Customer recovery uses email. Literal: $() `example` & café.", encoding="utf-8")
    definition["parameters"]["fixture"] = "evaldata/input.txt"
    definition["setupCommands"].append(_base_command_line([
        sys.executable, "-c", "import os; from pathlib import Path; "
        "Path(os.environ['HOME'], 'workspace', 'seed.txt').write_text('seed')",
    ]))
    path.write_text(yaml.safe_dump(definition))
    command, record = _recording_hermes_command(tmp_path)
    result = run_eval(path, output_root=tmp_path / "runs", hermes_command=command)
    agent_prompt = json.loads(record.read_text())[0]
    context = "Customer recovery uses email. Literal: $() `example` & café."
    expected = definition["prompt"] + ("\n\nProject context:\n" + context if prompt_mode == "input_context_only" else "")
    assert agent_prompt == expected
    assert "INTERNAL_METADATA_NOT_USER_INPUT" not in agent_prompt
    assert "evaldata/input.txt" not in agent_prompt
    if verifier_ok and prompt_mode == "input_context_only":
        assert context in json.loads(record.read_text())[1]
    assert result.passed is verifier_ok
    assert "VERIFIER EVIDENCE" in result.output
    if not verifier_ok:
        assert any("post-agent verifier failed" in reason for reason in result.failure_reasons)


@pytest.mark.parametrize("invalid", ["true", 1, None, []])
def test_request_only_rejects_non_boolean_configuration(tmp_path, invalid):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Do work", "expectations": ["Tracked"],
                                    "parameters": {"request_only": invalid}}))
    with pytest.raises(ValueError, match="request_only"):
        load_eval(path)


@pytest.mark.parametrize("invalid", ["true", 1, None, []])
def test_input_context_only_rejects_ambiguous_configuration(tmp_path, invalid):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Do work", "expectations": ["Done"],
                                   "parameters": {"input_context_only": invalid}}))
    with pytest.raises(ValueError, match="input_context_only"):
        load_eval(path)


def test_prompt_modes_cannot_conflict(tmp_path):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Do work", "expectations": ["Done"],
                                   "parameters": {"input_context_only": True, "request_only": True}}))
    with pytest.raises(ValueError, match="prompt modes"):
        load_eval(path)


def test_run_eval_expands_working_directory_against_isolated_home(tmp_path):
    test_root = tmp_path / "path with spaces & %UNSET_EVAL_VAR% shell-safe"
    test_root.mkdir()
    eval_dir = test_root / "skill"
    eval_dir.mkdir()
    setup_command = 'mkdir "%HOME%\\workspace"' if os.name == "nt" else 'mkdir -p "$HOME/workspace"'
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Build it\n"
        "expectations: [done appears]\n"
        f"setupCommands: [{json.dumps(setup_command)}]\n"
        "parameters:\n"
        "  working_directory: ~/workspace\n"
    )
    command, record_path = _cwd_recording_hermes_command(test_root)

    result = run_eval(eval_path, output_root=test_root / "runs", hermes_command=command)

    assert result.passed is True
    records = json.loads(record_path.read_text())
    assert records[0]["cwd"] == str(Path(result.run_dir) / "profile" / "workspace")


def _write_verifier_eval(eval_path: Path, verifier_program: str, expected_artifacts: list[str]) -> None:
    setup = 'mkdir "%HOME%\\workspace"' if os.name == "nt" else 'mkdir -p "$HOME/workspace"'
    (eval_path.parent / "verify.py").write_text(verifier_program)
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["verified"],
                "setupCommands": [setup],
                "parameters": {
                    "working_directory": "~/workspace",
                    "verification_script": "verify.py",
                    "expected_artifacts": expected_artifacts,
                },
            },
            sort_keys=False,
        )
    )


def test_declared_verifier_budget_allows_bounded_work_beyond_default(tmp_path, monkeypatch):
    package = tmp_path / "budget-probe"
    package.mkdir()
    path = package / "EVAL.yaml"
    _write_verifier_eval(path, "import time\nfrom pathlib import Path\ntime.sleep(0.2)\n"
                         "assert Path('seed.txt').read_text() == 'seed'\nprint('checked')\n", ["seed.txt"])
    definition = yaml.safe_load(path.read_text())
    definition["setupCommands"].append(_base_command_line([
        sys.executable, "-c", "import os; from pathlib import Path; "
        "Path(os.environ['HOME'], 'workspace', 'seed.txt').write_text('seed')",
    ]))
    monkeypatch.setattr(eval_core, "_VERIFIER_TIMEOUT_SECONDS", 0.05)
    command = _fake_hermes_command(tmp_path)
    path.write_text(yaml.safe_dump(definition))
    short = run_eval(path, output_root=tmp_path / "short", hermes_command=command)
    assert short.passed is False
    assert any("post-agent verifier" in reason for reason in short.failure_reasons)
    definition["parameters"]["verification_timeout_seconds"] = 5
    path.write_text(yaml.safe_dump(definition))
    longer = run_eval(path, output_root=tmp_path / "longer", hermes_command=command)
    assert longer.passed is True
    assert "checked" in longer.output
    assert '"timeout_seconds": 5' in longer.output


@pytest.mark.parametrize("budget", [0, 601, "240", True, None])
def test_verifier_budget_rejects_invalid_configuration(tmp_path, budget):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Do work", "expectations": ["Verified"],
                                    "parameters": {"verification_timeout_seconds": budget}}))
    with pytest.raises(ValueError, match="verification_timeout_seconds"):
        load_eval(path)


def test_verifier_budget_requires_a_trusted_verifier(tmp_path):
    path = tmp_path / "EVAL.yaml"
    path.write_text(yaml.safe_dump({"prompt": "Do work", "expectations": ["Verified"],
                                    "parameters": {"verification_timeout_seconds": 5}}))
    with pytest.raises(ValueError, match="verification_script"):
        load_eval(path)


@pytest.mark.skipif(os.name != "posix", reason="exercises the POSIX descriptor adapter")
def test_artifact_snapshot_rejects_in_place_change_after_descriptor_validation(tmp_path, monkeypatch):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    snapshot.mkdir()
    artifact = workspace / "artifact.txt"
    artifact.write_bytes(b"validated")
    real_read = eval_core.os.read
    changed = False

    def race_read(fd, size):
        nonlocal changed
        if not changed:
            changed = True
            # Separate the equal-size writes on coarse container filesystem clocks.
            time.sleep(0.01)
            artifact.write_bytes(b"substitut")
        return real_read(fd, size)

    monkeypatch.setattr(eval_core.os, "read", race_read)

    with pytest.raises(
        eval_core.PostAgentVerificationFailure,
        match="changed while being snapshotted",
    ):
        eval_core._snapshot_expected_artifacts(workspace, snapshot, ("artifact.txt",))


@pytest.mark.skipif(os.name != "posix", reason="POSIX ctime mutation detection")
def test_run_eval_rejects_same_size_artifact_rewrite_with_restored_mtime(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    _write_verifier_eval(
        eval_path,
        "from pathlib import Path\nassert Path('artifact.txt').read_bytes() == b'mutated!!'\n",
        ["artifact.txt"],
    )
    workspace_record = tmp_path / "workspace.txt"
    agent_script = tmp_path / "write_artifact.py"
    agent_script.write_text(
        "from pathlib import Path\n"
        f"Path({str(workspace_record)!r}).write_text(str(Path.cwd()))\n"
        "Path('artifact.txt').write_bytes(b'original!')\n"
        "print('verified')\n"
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)
    real_read = eval_core.os.read
    mutation_stats = []

    def race_read(fd, size):
        if not mutation_stats and workspace_record.exists():
            artifact = Path(workspace_record.read_text()) / "artifact.txt"
            before = artifact.stat()
            time.sleep(0.01)
            artifact.write_bytes(b"mutated!!")
            os.utime(artifact, ns=(before.st_atime_ns, before.st_mtime_ns))
            after = artifact.stat()
            mutation_stats.append((before, after))
        return real_read(fd, size)

    monkeypatch.setattr(eval_core.os, "read", race_read)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_base_command_line([sys.executable, str(agent_script)]),
        judge_command=judge,
    )

    assert mutation_stats, (result.failure_reasons, result.output)
    before, after = mutation_stats[0]
    assert after.st_size == before.st_size
    assert after.st_mtime_ns == before.st_mtime_ns
    assert after.st_ctime_ns != before.st_ctime_ns
    assert result.passed is False
    assert result.infrastructure_failure is False
    assert result.failure_reasons == ["expected artifact changed while being snapshotted: artifact.txt"]
    assert judge_prompt_path.exists() is False


@pytest.mark.skipif(os.name != "posix", reason="exercises POSIX open-inode semantics")
def test_artifact_snapshot_reads_opened_inode_when_path_target_is_swapped(tmp_path, monkeypatch):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    snapshot.mkdir()
    artifact = workspace / "artifact.txt"
    held = workspace / "held.txt"
    replacement = workspace / "replacement.txt"
    artifact.write_bytes(b"validated")
    replacement.write_bytes(b"later-bits")
    real_fstat = eval_core.os.fstat
    swapped = False

    def race_fstat(fd):
        nonlocal swapped
        info = real_fstat(fd)
        if not swapped and stat.S_ISREG(info.st_mode):
            swapped = True
            artifact.rename(held)
            replacement.rename(artifact)
            info = real_fstat(fd)
        return info

    monkeypatch.setattr(eval_core.os, "fstat", race_fstat)

    eval_core._snapshot_expected_artifacts(workspace, snapshot, ("artifact.txt",))

    assert (snapshot / "artifact.txt").read_bytes() == b"validated"
    assert artifact.read_bytes() == b"later-bits"


@pytest.mark.skipif(os.name == "nt", reason="POSIX root-swap regression")
def test_run_eval_snapshots_from_pre_agent_root_after_working_directory_swap(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    _write_verifier_eval(
        eval_path,
        "from pathlib import Path\nassert Path('artifact.txt').read_text() == 'external'\n",
        ["artifact.txt"],
    )
    external = tmp_path / "external"
    external.mkdir()
    (external / "artifact.txt").write_text("external")
    agent_script = tmp_path / "swap_workspace.py"
    agent_script.write_text(
        "from pathlib import Path\n"
        "import os\n"
        "root = Path.cwd()\n"
        "held = root.with_name(root.name + '-held')\n"
        "os.chdir(root.parent)\n"
        "root.rename(held)\n"
        f"root.symlink_to({str(external)!r}, target_is_directory=True)\n"
        "print('agent claims external artifact')\n"
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_base_command_line([sys.executable, str(agent_script)]),
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert result.failure_reasons == ["expected artifact is missing or not a file: artifact.txt"]
    assert judge_prompt_path.exists() is False


@pytest.mark.skipif(os.name != "posix", reason="POSIX descriptor capability test")
def test_posix_workspace_anchor_fails_closed_without_nofollow(tmp_path, monkeypatch):
    workspace = tmp_path / "workspace"
    workspace.mkdir()
    monkeypatch.delattr(eval_core.os, "O_NOFOLLOW")

    with pytest.raises(OSError, match="O_NOFOLLOW"):
        eval_core._PosixWorkspaceAnchor(workspace)


def test_windows_relative_open_parameters_deny_final_artifact_write_sharing():
    directory_access, directory_share, directory_options = (
        eval_core._windows_relative_open_parameters(directory=True)
    )
    artifact_access, artifact_share, artifact_options = (
        eval_core._windows_relative_open_parameters(directory=False)
    )

    assert directory_access == artifact_access == 0x0001 | 0x0080 | 0x00100000
    assert directory_share == 0x1 | 0x2
    assert artifact_share == 0x1
    assert directory_options == 0x20 | 0x00200000 | 0x1
    assert artifact_options == 0x20 | 0x00200000 | 0x40


class _FakeWindowsHandleApi:
    def __init__(self, nodes):
        root = eval_core._WindowsFileInfo(True, False, False, 0, (1, 1), 1)
        self.nodes = {(): (root, b""), **nodes}
        self.closed = []

    def open_root(self, path):
        return ()

    def open_relative(self, parent, name, *, directory):
        handle = (*parent, name)
        if handle not in self.nodes:
            raise FileNotFoundError(name)
        return handle

    def info(self, handle):
        return self.nodes[handle][0]

    def read(self, handle, limit):
        return self.nodes[handle][1][:limit]

    def close(self, handle):
        self.closed.append(handle)


def test_windows_workspace_anchor_snapshots_without_posix_dir_fd(tmp_path, monkeypatch):
    directory = eval_core._WindowsFileInfo(True, False, False, 0, (1, 2), 3)
    regular = eval_core._WindowsFileInfo(False, True, False, 4, (1, 4), 5)
    api = _FakeWindowsHandleApi({("nested",): (directory, b""), ("nested", "a.txt"): (regular, b"safe")})
    anchor = eval_core._WindowsWorkspaceAnchor(Path("C:/workspace"), api=api)
    snapshot = tmp_path / "snapshot"
    snapshot.mkdir()
    monkeypatch.setattr(eval_core.os, "open", lambda *args, **kwargs: (_ for _ in ()).throw(NotImplementedError()))

    try:
        eval_core._snapshot_expected_artifacts(anchor, snapshot, ("nested/a.txt",))
    finally:
        anchor.close()

    assert (snapshot / "nested" / "a.txt").read_bytes() == b"safe"
    assert set(api.closed) == {(), ("nested",), ("nested", "a.txt")}


def test_windows_workspace_anchor_rejects_reparse_component_and_closes_handles(tmp_path):
    reparse = eval_core._WindowsFileInfo(True, False, True, 0, (1, 2), 3)
    api = _FakeWindowsHandleApi({("link",): (reparse, b"")})
    anchor = eval_core._WindowsWorkspaceAnchor(Path("C:/workspace"), api=api)
    snapshot = tmp_path / "snapshot"
    snapshot.mkdir()

    try:
        with pytest.raises(eval_core.PostAgentVerificationFailure, match="must not use reparse points"):
            eval_core._snapshot_expected_artifacts(anchor, snapshot, ("link/a.txt",))
    finally:
        anchor.close()

    assert set(api.closed) == {(), ("link",)}


def _windows_open_for_write(path):
    import ctypes
    from ctypes import wintypes

    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel32.CreateFileW.argtypes = [
        wintypes.LPCWSTR,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.LPVOID,
        wintypes.DWORD,
        wintypes.DWORD,
        wintypes.HANDLE,
    ]
    kernel32.CreateFileW.restype = wintypes.HANDLE
    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel32.CloseHandle.restype = wintypes.BOOL
    ctypes.set_last_error(0)
    handle = kernel32.CreateFileW(
        str(path), 0x40000000, 0x1 | 0x2, None, 3, 0x80, None
    )
    return kernel32, handle, ctypes.get_last_error(), wintypes.HANDLE(-1).value


@pytest.mark.skipif(os.name != "nt", reason="requires Windows native handles")
def test_windows_native_workspace_anchor_reads_nested_regular_file(tmp_path):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    (workspace / "nested").mkdir(parents=True)
    snapshot.mkdir()
    (workspace / "nested" / "a.txt").write_bytes(b"safe")
    anchor = eval_core._WindowsWorkspaceAnchor(workspace)

    try:
        eval_core._snapshot_expected_artifacts(anchor, snapshot, ("nested/a.txt",))
    finally:
        anchor.close()

    assert (snapshot / "nested" / "a.txt").read_bytes() == b"safe"


@pytest.mark.skipif(os.name != "nt", reason="requires Windows native sharing semantics")
def test_windows_native_workspace_anchor_denies_same_size_write_while_reading(
    tmp_path, monkeypatch
):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    snapshot.mkdir()
    artifact = workspace / "artifact.txt"
    artifact.write_bytes(b"validated")
    api = eval_core._NativeWindowsHandleApi()
    anchor = eval_core._WindowsWorkspaceAnchor(workspace, api=api)
    real_read = api.read
    blocked = []

    def attempt_write_then_read(handle, limit):
        kernel32, writer, error, invalid_handle = _windows_open_for_write(artifact)
        if writer != invalid_handle:
            kernel32.CloseHandle(writer)
            pytest.fail("Windows same-size write unexpectedly bypassed the retained handle")
        blocked.append(error)
        return real_read(handle, limit)

    monkeypatch.setattr(api, "read", attempt_write_then_read)

    try:
        eval_core._snapshot_expected_artifacts(anchor, snapshot, ("artifact.txt",))
    finally:
        anchor.close()

    assert blocked
    assert blocked[0] == 32  # ERROR_SHARING_VIOLATION
    assert artifact.read_bytes() == b"validated"
    assert (snapshot / "artifact.txt").read_bytes() == b"validated"


@pytest.mark.skipif(os.name != "nt", reason="requires Windows native sharing semantics")
def test_windows_native_workspace_anchor_fails_closed_with_existing_writer(tmp_path):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    snapshot.mkdir()
    artifact = workspace / "artifact.txt"
    artifact.write_bytes(b"validated")
    anchor = eval_core._WindowsWorkspaceAnchor(workspace)

    try:
        kernel32, writer, error, invalid_handle = _windows_open_for_write(artifact)
        assert writer != invalid_handle, error
        try:
            with pytest.raises(
                eval_core.PostAgentVerificationFailure,
                match="could not be opened securely",
            ):
                eval_core._snapshot_expected_artifacts(
                    anchor, snapshot, ("artifact.txt",)
                )
        finally:
            assert kernel32.CloseHandle(writer)
    finally:
        anchor.close()

    assert not (snapshot / "artifact.txt").exists()


@pytest.mark.parametrize("operation", ["rename", "delete"])
@pytest.mark.skipif(os.name != "nt", reason="requires Windows native sharing semantics")
def test_windows_native_workspace_anchor_denies_path_swap_while_reading(
    tmp_path, monkeypatch, operation
):
    workspace = tmp_path / "workspace"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    snapshot.mkdir()
    artifact = workspace / "artifact.txt"
    artifact.write_bytes(b"validated")
    api = eval_core._NativeWindowsHandleApi()
    anchor = eval_core._WindowsWorkspaceAnchor(workspace, api=api)
    real_read = api.read
    blocked = []

    def attempt_swap_then_read(handle, limit):
        try:
            if operation == "rename":
                artifact.rename(workspace / "held.txt")
            else:
                artifact.unlink()
        except OSError as exc:
            blocked.append(exc)
        else:
            pytest.fail(f"Windows {operation} unexpectedly bypassed the retained handle")
        return real_read(handle, limit)

    monkeypatch.setattr(api, "read", attempt_swap_then_read)

    try:
        eval_core._snapshot_expected_artifacts(anchor, snapshot, ("artifact.txt",))
    finally:
        anchor.close()

    assert blocked
    assert artifact.read_bytes() == b"validated"
    assert (snapshot / "artifact.txt").read_bytes() == b"validated"


@pytest.mark.skipif(os.name != "nt", reason="requires Windows junctions")
def test_windows_native_workspace_anchor_rejects_junction_component(tmp_path):
    workspace = tmp_path / "workspace"
    outside = tmp_path / "outside"
    snapshot = tmp_path / "snapshot"
    workspace.mkdir()
    outside.mkdir()
    snapshot.mkdir()
    (outside / "a.txt").write_bytes(b"external")
    subprocess.run(
        ["cmd", "/c", "mklink", "/J", str(workspace / "link"), str(outside)],
        check=True,
        capture_output=True,
        text=True,
    )
    anchor = eval_core._WindowsWorkspaceAnchor(workspace)

    try:
        with pytest.raises(eval_core.PostAgentVerificationFailure, match="must not use reparse points"):
            eval_core._snapshot_expected_artifacts(anchor, snapshot, ("link/a.txt",))
    finally:
        anchor.close()


def test_run_eval_uses_pre_agent_package_verifier_not_workspace_forgery(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    trusted_verifier = eval_dir / "verify.py"
    trusted_verifier.write_text(
        "from pathlib import Path\n"
        "assert Path('index.html').read_text() == 'genuine'\n"
        "print('TRUSTED VERIFIER PASSED')\n"
    )
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["verified"],
                "setupCommands": [
                    'mkdir "%HOME%\\workspace"'
                    if os.name == "nt"
                    else 'mkdir -p "$HOME/workspace"'
                ],
                "parameters": {
                    "working_directory": "~/workspace",
                    "verification_script": "verify.py",
                    "expected_artifacts": ["index.html"],
                },
            },
            sort_keys=False,
        )
    )
    forged = "print('FORGED VERIFIER PASSED')\n"
    agent = _artifact_writing_agent_command(
        tmp_path, {"index.html": "bogus", "verify.py": forged}
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)
    original_package_bytes = trusted_verifier.read_bytes()

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=agent,
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert result.failure_reasons == ["post-agent verifier failed with exit code 1"]
    assert judge_prompt_path.exists() is False
    assert "TRUSTED VERIFIER PASSED" not in result.output
    assert "FORGED VERIFIER PASSED" not in result.output
    assert "Trusted post-agent verifier evidence" not in result.output
    assert trusted_verifier.read_bytes() == original_package_bytes


def test_run_eval_terminates_verifier_during_sustained_output_overflow(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    verifier = eval_dir / "verify.py"
    verifier.write_text(
        "import os, sys\n"
        "chunk = b'x' * 4096\n"
        "while True:\n"
        "    os.write(sys.stdout.fileno(), chunk)\n"
    )
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["verified"],
                "setupCommands": [
                    'mkdir "%HOME%\\workspace"'
                    if os.name == "nt"
                    else 'mkdir -p "$HOME/workspace"'
                ],
                "parameters": {
                    "working_directory": "~/workspace",
                    "verification_script": "verify.py",
                    "expected_artifacts": ["artifact.txt"],
                },
            },
            sort_keys=False,
        )
    )
    monkeypatch.setattr(eval_core, "_VERIFIER_OUTPUT_LIMIT", 1024)
    monkeypatch.setattr(eval_core, "_VERIFIER_TIMEOUT_SECONDS", 30)
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)
    original_verifier = verifier.read_bytes()

    started = time.monotonic()
    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_artifact_writing_agent_command(tmp_path, {"artifact.txt": "safe"}),
        judge_command=judge,
    )

    # Windows job-object startup and teardown can be materially slower on a
    # loaded hosted runner. Keep the bound below half the 30-second verifier
    # timeout while retaining the tighter regression signal elsewhere.
    assert time.monotonic() - started < (15 if os.name == "nt" else 3)
    assert result.passed is False
    assert result.infrastructure_failure is False
    assert result.failure_reasons == ["post-agent verifier exceeded output limit"]
    assert len(result.output.encode("utf-8")) < 4096
    assert judge_prompt_path.exists() is False
    assert verifier.read_bytes() == original_verifier


def test_run_eval_executes_declared_verifier_before_judge_and_supplies_trusted_evidence(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    verifier = (
        "from pathlib import Path\n"
        "assert Path('index.html').read_text() == 'built'\n"
        "print('DETERMINISTIC VERIFIER PASSED')\n"
    )
    _write_verifier_eval(eval_path, verifier, ["index.html"])
    agent = _artifact_writing_agent_command(
        tmp_path, {"index.html": "built", "verify.py": "print('forged')\n"}
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=agent,
        judge_command=judge,
    )

    assert result.passed is True
    assert result.infrastructure_failure is False
    judge_prompt = judge_prompt_path.read_text()
    assert "Only capture provenance" in judge_prompt
    assert "DETERMINISTIC VERIFIER PASSED" in judge_prompt
    assert '"index.html"' in judge_prompt
    assert "--- VERIFIER EVIDENCE ---" in result.output


def test_run_eval_rejects_missing_artifact_before_judge(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    _write_verifier_eval(eval_path, "print('must not run')\n", ["index.html"])
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_artifact_writing_agent_command(
            tmp_path, {"verify.py": "print('must not run')\n"}
        ),
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert "expected artifact is missing or not a file: index.html" in result.failure_reasons
    assert judge_prompt_path.exists() is False


def test_run_eval_rejects_verifier_failure_before_judge(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    _write_verifier_eval(
        eval_path,
        "import sys\nprint('VERIFICATION FAILED')\nsys.exit(7)\n",
        ["index.html"],
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_artifact_writing_agent_command(
            tmp_path,
            {
                "index.html": "claimed",
                "verify.py": "import sys\nprint('VERIFICATION FAILED')\nsys.exit(7)\n",
            },
        ),
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert "post-agent verifier failed with exit code 7" in result.failure_reasons
    assert "VERIFICATION FAILED" in result.output
    assert judge_prompt_path.exists() is False


def test_run_eval_rejects_verifier_paths_that_escape_isolation(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "artifact.txt").write_text("outside")
    setup_marker = tmp_path / "unsafe-setup-ran"
    (eval_dir / "verify.py").write_text("pass\n")
    setup_command = _base_command_line(
        [
            sys.executable,
            "-c",
            f"from pathlib import Path; Path({str(setup_marker)!r}).write_text('ran')",
        ]
    )
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["verified"],
                "setupCommands": [setup_command],
                "parameters": {
                    "working_directory": str(outside),
                    "verification_script": "verify.py",
                    "expected_artifacts": ["artifact.txt"],
                },
            }
        )
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is True
    assert "eval execution failed (ValueError)" in result.failure_reasons
    assert setup_marker.exists() is False
    assert judge_prompt_path.exists() is False


def test_run_eval_rejects_expected_artifact_symlink_escape(tmp_path):
    if os.name == "nt":
        pytest.skip("symlink creation may require Windows privileges")
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    _write_verifier_eval(eval_path, "print('verified')\n", ["artifact.txt"])
    outside = tmp_path / "outside.txt"
    outside.write_text("outside")
    agent = _artifact_writing_agent_command(tmp_path, {})
    agent_script = Path(shlex.split(agent)[1])
    agent_script.write_text(
        "import pathlib\n"
        f"pathlib.Path('artifact.txt').symlink_to({str(outside)!r})\n"
        "print('agent claims success')\n"
    )
    judge, judge_prompt_path = _judge_prompt_recording_command(tmp_path)

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=agent,
        judge_command=judge,
    )

    assert result.passed is False
    assert result.infrastructure_failure is False
    assert "expected artifact must not use symlinks: artifact.txt" in result.failure_reasons
    assert judge_prompt_path.exists() is False


def test_load_eval_treats_verification_script_as_a_package_path_not_a_command(tmp_path):
    if os.name == "nt":
        pytest.skip("POSIX path metacharacter contract")
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    injected = tmp_path / "shell-injected"
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        yaml.safe_dump(
            {
                "prompt": "Build it",
                "expectations": ["verified"],
                "parameters": {
                    "verification_script": f"verify.py ; touch {injected}",
                    "expected_artifacts": ["artifact.txt"],
                },
            }
        )
    )

    with pytest.raises(ValueError, match="existing file"):
        load_eval(eval_path)
    assert injected.exists() is False


def test_run_eval_does_not_hang_on_descendant_holding_output_pipes(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    started = time.monotonic()
    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_lingering_child_hermes_command(tmp_path),
    )

    assert result.passed is True
    # Keep the bound well below the descendant's 15-second sleep while allowing
    # slower Windows runners enough time for process-job cleanup.
    assert time.monotonic() - started < 5


def test_oneshot_escalates_when_descendant_ignores_sigterm(tmp_path):
    if os.name != "posix":
        pytest.skip("POSIX process-group behavior")
    ready = tmp_path / "ready"
    survived = tmp_path / "survived"
    script = tmp_path / "stubborn_descendant.py"
    child_code = (
        "import pathlib,signal,time;"
        "signal.signal(signal.SIGTERM, signal.SIG_IGN);"
        f"pathlib.Path({str(ready)!r}).write_text('ready');"
        "time.sleep(0.5);"
        f"pathlib.Path({str(survived)!r}).write_text('survived')"
    )
    script.write_text(
        "import pathlib,subprocess,sys,time\n"
        f"subprocess.Popen([sys.executable, '-c', {child_code!r}])\n"
        f"ready = pathlib.Path({str(ready)!r})\n"
        "while not ready.exists(): time.sleep(0.01)\n"
    )

    _run_oneshot_command(
        f"{sys.executable} {script}",
        cwd=tmp_path,
        env=os.environ.copy(),
        timeout=2,
    )
    time.sleep(0.7)

    assert survived.exists() is False


@pytest.mark.skipif(os.name != "posix", reason="POSIX process-group behavior")
def test_posix_group_cleanup_escalates_when_initial_sigterm_is_permission_denied(monkeypatch):
    calls = []

    def fake_killpg(process_group_id, sig):
        calls.append((process_group_id, sig))
        if sig == eval_core.signal.SIGTERM:
            raise PermissionError("denied")

    monkeypatch.setattr(eval_core.os, "killpg", fake_killpg)

    eval_core._terminate_posix_process_group(12345)

    assert calls == [
        (12345, eval_core.signal.SIGTERM),
        (12345, eval_core.signal.SIGKILL),
    ]


def test_run_eval_setup_does_not_hang_on_descendant_holding_output_pipes(tmp_path):
    setup_script = tmp_path / "setup_with_lingering_child.py"
    setup_script.write_text(
        "import subprocess, sys\n"
        "subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(15)'])\n"
        "print('setup complete')\n"
    )
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Say done\n"
        "expectations: [done appears]\n"
        f"setupCommands: [{json.dumps(f'{sys.executable} {setup_script}')} ]\n"
    )

    started = time.monotonic()
    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path))

    assert result.passed is True
    # Prove the runner does not wait for the 15-second descendant while
    # allowing the same Windows cleanup margin used by the agent-path test.
    assert time.monotonic() - started < (5 if os.name == "nt" else 2)


def test_oneshot_output_limit_includes_truncation_marker_within_bound(tmp_path):
    completed = _run_oneshot_command(
        [sys.executable, "-c", "print('x' * 1000)"],
        cwd=tmp_path,
        env=os.environ.copy(),
        timeout=5,
        output_limit=128,
    )

    assert len(completed.stdout) <= 128
    assert "output truncated by eval runner" in completed.stdout


def test_oneshot_timeout_does_not_expose_the_full_command(tmp_path):
    command = f"{sys.executable} -c {json.dumps('import time; time.sleep(5)')} SUPERSECRET"

    with pytest.raises(RuntimeError) as exc_info:
        _run_oneshot_command(command, cwd=tmp_path, env=dict(os.environ), timeout=0.01)

    message = str(exc_info.value)
    assert "timed out after" in message
    assert "SUPERSECRET" not in message


@pytest.mark.skipif(os.name != "posix", reason="POSIX mocked cleanup path")
def test_oneshot_timeout_uses_bounded_post_cleanup_wait(tmp_path, monkeypatch):
    wait_calls = []

    class FakeProcess:
        pid = 12345

        def wait(self, timeout=None):
            wait_calls.append(timeout)
            raise eval_core.subprocess.TimeoutExpired(["fake"], timeout)

        def poll(self):
            return None

        def kill(self):
            return None

    monkeypatch.setattr(eval_core.subprocess, "Popen", lambda *args, **kwargs: FakeProcess())
    monkeypatch.setattr(eval_core, "_terminate_posix_process_group", lambda _pid: None)

    with pytest.raises(RuntimeError, match="timed out after"):
        _run_oneshot_command(
            ["fake"],
            cwd=tmp_path,
            env={},
            timeout=0.01,
        )

    assert wait_calls == [0.01, 1.0]


@pytest.mark.skipif(os.name != "posix", reason="POSIX process-group behavior")
def test_run_oneshot_timeout_sends_sigterm_before_sigkill(tmp_path):
    marker = tmp_path / "term-received"
    script = tmp_path / "term_handler.py"
    script.write_text(
        "import pathlib, signal, time\n"
        f"marker = pathlib.Path({str(marker)!r})\n"
        "signal.signal(signal.SIGTERM, lambda *_: marker.write_text('term'))\n"
        "while True:\n"
        "    time.sleep(0.05)\n"
    )

    with pytest.raises(RuntimeError, match="timed out after"):
        _run_oneshot_command(
            [sys.executable, str(script)],
            cwd=tmp_path,
            env=os.environ.copy(),
            timeout=1,
        )

    assert marker.read_text() == "term"


@pytest.mark.skipif(os.name != "nt", reason="actual Windows argv behavior")
def test_windows_oneshot_preserves_shell_metacharacter_prompt_bytes(tmp_path):
    recorder = tmp_path / "record_windows_prompt.py"
    recorded = tmp_path / "windows-prompt.txt"
    recorder.write_text(
        "import pathlib, sys\n"
        "pathlib.Path(sys.argv[1]).write_text(sys.argv[-1], encoding='utf-8')\n"
    )
    prompt = "literal & | < > ^ % ! ; $ ` quote=\" apostrophe=' newline\n한국어"
    base_command = f'"{sys.executable}" "{recorder}" "{recorded}"'
    command = eval_core._build_oneshot_command(base_command, prompt)

    completed = _run_oneshot_command(
        command,
        cwd=tmp_path,
        env=os.environ.copy(),
        timeout=5,
    )

    assert completed.returncode == 0
    assert recorded.read_text(encoding="utf-8") == prompt


def test_windows_job_creation_failure_kills_suspended_process_with_bounded_wait(monkeypatch):
    wait_calls = []

    class FakeProcess:
        killed = False

        def poll(self):
            return None

        def kill(self):
            self.killed = True

        def wait(self, timeout=None):
            wait_calls.append(timeout)
            return -9

    proc = FakeProcess()
    monkeypatch.setattr(
        eval_core,
        "_create_windows_kill_job",
        lambda _proc: (_ for _ in ()).throw(OSError("job setup failed")),
    )

    with pytest.raises(OSError, match="job setup failed"):
        eval_core._prepare_windows_isolated_process(proc)

    assert proc.killed is True
    assert wait_calls == [1.0]


@pytest.mark.skipif(os.name != "nt", reason="actual Windows Job Object behavior")
def test_windows_job_kills_descendant_after_successful_parent_exit(tmp_path):
    marker = tmp_path / "windows-child-survived"
    child = tmp_path / "windows_child.py"
    child.write_text(
        "import pathlib, time\n"
        "time.sleep(2)\n"
        f"pathlib.Path({str(marker)!r}).write_text('survived')\n"
    )
    parent = tmp_path / "windows_parent.py"
    parent.write_text(
        "import subprocess, sys\n"
        f"subprocess.Popen([sys.executable, {str(child)!r}])\n"
    )

    started = time.monotonic()
    _run_oneshot_command(
        [sys.executable, str(parent)],
        cwd=tmp_path,
        env=os.environ.copy(),
        timeout=5,
    )
    assert time.monotonic() - started < 2
    time.sleep(2.5)

    assert marker.exists() is False


@pytest.mark.skipif(os.name != "nt", reason="actual Windows Job Object behavior")
def test_windows_timeout_kills_descendant_tree(tmp_path):
    marker = tmp_path / "windows-timeout-child-survived"
    child = tmp_path / "windows_timeout_child.py"
    child.write_text(
        "import pathlib, time\n"
        "time.sleep(2)\n"
        f"pathlib.Path({str(marker)!r}).write_text('survived')\n"
    )
    parent = tmp_path / "windows_timeout_parent.py"
    parent.write_text(
        "import subprocess, sys, time\n"
        f"subprocess.Popen([sys.executable, {str(child)!r}])\n"
        "time.sleep(10)\n"
    )

    with pytest.raises(RuntimeError, match="timed out after"):
        _run_oneshot_command(
            [sys.executable, str(parent)],
            cwd=tmp_path,
            env=os.environ.copy(),
            timeout=1,
        )
    time.sleep(2.5)

    assert marker.exists() is False


def test_run_eval_does_not_inherit_host_credential_environment(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    variable = "OPENAI_API_KEY"
    monkeypatch.setenv(variable, "host-secret-value")
    command, record = _environment_recording_hermes_command(tmp_path, variable)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=command)

    assert result.passed is True
    assert json.loads(record.read_text()) == [None, None]


def test_run_eval_overlays_runtime_model_selection_into_isolated_profile(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n"
        "  default: gpt-test-model\n"
        "  provider: openai-codex\n"
        "  base_url: https://example.invalid/codex\n"
        "agent:\n"
        "  max_turns: 999\n"
    )
    (credential_home / "auth.json").write_text('{"credential": "test-only"}')
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))

    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    isolated = yaml.safe_load((Path(result.run_dir) / "profile" / "config.yaml").read_text())
    assert isolated["model"] == {
        "default": "gpt-test-model",
        "provider": "openai-codex",
        "base_url": "https://example.invalid/codex",
    }
    assert isolated["agent"]["max_turns"] != 999
    assert (Path(result.run_dir) / "profile" / "auth.json").is_file()


def test_run_eval_copies_only_active_provider_credentials(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n  default: gpt-test-model\n  provider: openai-codex\n"
    )
    (credential_home / "auth.json").write_text(
        json.dumps(
            {
                "version": 1,
                "active_provider": "openai-codex",
                "providers": {
                    "openai-codex": {"token": "active"},
                    "anthropic": {"token": "judge"},
                    "copilot": {"token": "unrelated"},
                },
                "credential_pool": {
                    "openai-codex": [{"token": "active"}],
                    "anthropic": [{"token": "judge"}],
                    "copilot": [{"token": "unrelated"}],
                },
            }
        )
    )
    (credential_home / ".env").write_text(
        "OPENAI_API_KEY=active-provider\nANTHROPIC_API_KEY=judge-provider\n"
        "GITHUB_TOKEN=unrelated-provider\nPASSWORD=unrelated\n"
    )
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
        judge_command=_judge_output_command(
            tmp_path, json.dumps({"passed": True, "failure_reasons": []})
        )
        + " --provider anthropic",
    )

    profile = Path(result.run_dir) / "profile"
    isolated_auth = json.loads((profile / "auth.json").read_text())
    assert set(isolated_auth["providers"]) == {"openai-codex", "anthropic"}
    assert set(isolated_auth["credential_pool"]) == {"openai-codex", "anthropic"}
    isolated_env = (profile / ".env").read_text()
    assert "OPENAI_API_KEY=active-provider" not in isolated_env
    assert "ANTHROPIC_API_KEY=judge-provider" in isolated_env
    assert "unrelated-provider" not in isolated_env
    assert "PASSWORD" not in isolated_env


def test_explicit_candidate_and_judge_providers_replace_unrelated_defaults(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n  default: gpt-test-model\n  provider: openai-codex\n"
    )
    (credential_home / "auth.json").write_text(
        json.dumps(
            {
                "active_provider": "openai-codex",
                "providers": {
                    "openai-codex": {"token": "unrelated-default"},
                    "anthropic": {"token": "selected"},
                },
            }
        )
    )
    (credential_home / ".env").write_text(
        "OPENAI_API_KEY=unrelated-default\nANTHROPIC_API_KEY=selected\n"
    )
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path) + " --provider anthropic",
        judge_command=_judge_output_command(
            tmp_path, json.dumps({"passed": True, "failure_reasons": []})
        )
        + " --provider anthropic",
    )

    profile = Path(result.run_dir) / "profile"
    isolated_auth = json.loads((profile / "auth.json").read_text())
    assert set(isolated_auth["providers"]) == {"anthropic"}
    isolated_env = (profile / ".env").read_text()
    assert "ANTHROPIC_API_KEY=selected" in isolated_env
    assert "unrelated-default" not in isolated_env


def test_runtime_provider_parsing_uses_last_option_and_stops_at_double_dash(tmp_path):
    (tmp_path / "config.yaml").write_text(
        "model:\n  default: test-model\n  provider: openrouter\n"
    )

    assert eval_core._runtime_provider_names(
        tmp_path,
        ("hermes --provider anthropic --provider=openai-api -t skills",),
    ) == {"openai-api"}
    assert eval_core._runtime_provider_names(
        tmp_path,
        ("hermes -t skills -- --provider anthropic",),
    ) == {"openrouter"}


def test_unknown_provider_credential_selection_fails_closed(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n  default: test-model\n  provider: definitely-unsupported-provider\n"
    )
    (credential_home / ".env").write_text(
        "DEFINITELY_UNSUPPORTED_PROVIDER_API_KEY=unrelated\n"
    )
    (credential_home / "auth.json").write_text(
        json.dumps(
            {
                "active_provider": "definitely-unsupported-provider",
                "providers": {
                    "definitely-unsupported-provider": {"token": "UNKNOWN_SECRET"}
                },
                "credential_pool": {
                    "definitely-unsupported-provider": [{"token": "POOL_SECRET"}]
                },
            }
        )
    )
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    run_profile = tmp_path / "isolated"
    run_profile.mkdir()

    eval_core._copy_runtime_credentials(run_profile, ("hermes -t skills",))

    assert (run_profile / ".env").read_text() == ""
    isolated_auth_text = (run_profile / "auth.json").read_text()
    isolated_auth = json.loads(isolated_auth_text)
    assert "active_provider" not in isolated_auth
    assert isolated_auth["providers"] == {}
    assert isolated_auth["credential_pool"] == {}
    assert "UNKNOWN_SECRET" not in isolated_auth_text
    assert "POOL_SECRET" not in isolated_auth_text


@pytest.mark.parametrize(
    ("provider", "selected_line", "unrelated_line"),
    [
        ("huggingface", "HF_TOKEN=selected", "HUGGINGFACE_OTHER_TOKEN=unrelated"),
        ("google", "GEMINI_API_KEY=selected", "OPENAI_API_KEY=unrelated"),
        ("zai", "GLM_API_KEY=selected", "OPENAI_API_KEY=unrelated"),
        ("z-ai", "Z_AI_API_KEY=selected", "OPENAI_API_KEY=unrelated"),
        ("kimi-coding", "KIMI_CODING_API_KEY=selected", "KIMI_CN_API_KEY=unrelated"),
        ("anthropic", "ANTHROPIC_TOKEN=selected", "OPENAI_API_KEY=unrelated"),
        ("openai-api", "OPENAI_API_KEY=selected", "ANTHROPIC_API_KEY=unrelated"),
        ("novita-ai", "NOVITA_API_KEY=selected", "OPENAI_API_KEY=unrelated"),
        ("novitaai", "NOVITA_API_KEY=selected", "OPENAI_API_KEY=unrelated"),
        ("nim", "NVIDIA_API_KEY=selected", "NIM_API_KEY=unrelated"),
        ("qwen", "DASHSCOPE_API_KEY=selected", "QWEN_API_KEY=unrelated"),
        ("step", "STEPFUN_API_KEY=selected", "STEP_API_KEY=unrelated"),
        ("github", "COPILOT_GITHUB_TOKEN=selected", "GITHUB_API_KEY=unrelated"),
        ("deep-seek", "DEEPSEEK_API_KEY=selected", "DEEP_SEEK_API_KEY=unrelated"),
        ("lm-studio", "LM_API_KEY=selected", "LM_STUDIO_API_KEY=unrelated"),
        ("x.ai", "XAI_API_KEY=selected", "X_AI_API_KEY=unrelated"),
        ("arcee-ai", "ARCEEAI_API_KEY=selected", "ARCEE_AI_API_KEY=unrelated"),
        ("gmi-cloud", "GMI_API_KEY=selected", "GMI_CLOUD_API_KEY=unrelated"),
        ("tencent", "TOKENHUB_API_KEY=selected", "TENCENT_API_KEY=unrelated"),
        ("opencode-go", "OPENCODE_GO_API_KEY=selected", "OPENCODE_ZEN_API_KEY=unrelated"),
        ("minimax-cn", "MINIMAX_CN_API_KEY=selected", "MINIMAX_API_KEY=unrelated"),
    ],
)
def test_provider_registry_copies_exact_supported_credentials(
    tmp_path, monkeypatch, provider, selected_line, unrelated_line
):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        f"model:\n  default: test-model\n  provider: {provider}\n"
    )
    (credential_home / ".env").write_text(f"{selected_line}\n{unrelated_line}\n")
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    run_profile = tmp_path / "isolated"
    run_profile.mkdir()

    eval_core._copy_runtime_credentials(run_profile, ("hermes -t skills",))

    isolated_env = (run_profile / ".env").read_text()
    assert selected_line in isolated_env
    assert unrelated_line not in isolated_env


def test_openai_codex_copies_oauth_state_without_openai_api_key(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n  default: gpt-test-model\n  provider: openai-codex\n"
    )
    (credential_home / "auth.json").write_text(
        json.dumps(
            {
                "active_provider": "openai-codex",
                "providers": {"openai-codex": {"token": "oauth-test-value"}},
            }
        )
    )
    (credential_home / ".env").write_text("OPENAI_API_KEY=unrelated-api-key\n")
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    run_profile = tmp_path / "isolated"
    run_profile.mkdir()

    eval_core._copy_runtime_credentials(run_profile, ("hermes -t skills",))

    isolated_auth = json.loads((run_profile / "auth.json").read_text())
    assert set(isolated_auth["providers"]) == {"openai-codex"}
    assert (run_profile / ".env").read_text() == ""


@pytest.mark.parametrize(
    ("provider_alias", "canonical_provider", "synthetic_env"),
    [
        ("x-ai-oauth", "xai-oauth", "X_AI_OAUTH_API_KEY"),
        ("grok-oauth", "xai-oauth", "GROK_OAUTH_API_KEY"),
        ("xai-grok-oauth", "xai-oauth", "XAI_GROK_OAUTH_API_KEY"),
        ("github-copilot-acp", "copilot-acp", "GITHUB_COPILOT_ACP_API_KEY"),
    ],
)
def test_oauth_and_external_aliases_copy_auth_without_synthetic_api_keys(
    tmp_path, monkeypatch, provider_alias, canonical_provider, synthetic_env
):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        f"model:\n  default: test-model\n  provider: {provider_alias}\n"
    )
    (credential_home / "auth.json").write_text(
        json.dumps(
            {
                "active_provider": canonical_provider,
                "providers": {canonical_provider: {"token": "oauth-test-value"}},
            }
        )
    )
    (credential_home / ".env").write_text(f"{synthetic_env}=unrelated\n")
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    run_profile = tmp_path / "isolated"
    run_profile.mkdir()

    eval_core._copy_runtime_credentials(run_profile, ("hermes -t skills",))

    isolated_auth = json.loads((run_profile / "auth.json").read_text())
    assert set(isolated_auth["providers"]) == {canonical_provider}
    assert (run_profile / ".env").read_text() == ""


def test_run_eval_preserves_complete_aws_credential_tuple_for_bedrock(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n  default: bedrock-test-model\n  provider: amazon-bedrock\n"
    )
    (credential_home / ".env").write_text(
        "AWS_ACCESS_KEY_ID=test-access-id\n"
        "AWS_SECRET_ACCESS_KEY=test-secret-value\n"
        "AWS_SESSION_TOKEN=test-session-value\n"
        "AWS_PRIVATE_KEY=test-private-value\n"
        "AWS_PASSPHRASE=test-passphrase-value\n"
        "OPENAI_API_KEY=unrelated-provider\n"
    )
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    isolated_env = (Path(result.run_dir) / "profile" / ".env").read_text()
    assert "AWS_ACCESS_KEY_ID=test-access-id" in isolated_env
    assert "AWS_SECRET_ACCESS_KEY=test-secret-value" in isolated_env
    assert "AWS_SESSION_TOKEN=test-session-value" in isolated_env
    assert "AWS_PRIVATE_KEY=test-private-value" in isolated_env
    assert "AWS_PASSPHRASE=test-passphrase-value" in isolated_env
    assert "unrelated-provider" not in isolated_env


@pytest.mark.skipif(os.name == "nt", reason="POSIX permission mode bits")
def test_run_eval_restricts_isolated_profile_and_credential_permissions(tmp_path, monkeypatch):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    auth = credential_home / "auth.json"
    dotenv = credential_home / ".env"
    auth.write_text('{"credential": "test-only"}')
    dotenv.write_text("TEST_ONLY=value\n")
    auth.chmod(0o644)
    dotenv.chmod(0o644)
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))

    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path))

    profile = Path(result.run_dir) / "profile"
    assert profile.stat().st_mode & 0o777 == 0o700
    assert (profile / "auth.json").stat().st_mode & 0o777 == 0o600
    assert (profile / ".env").stat().st_mode & 0o777 == 0o600
    assert (Path(result.run_dir) / "prompt.txt").stat().st_mode & 0o777 == 0o600
    assert Path(result.result_path).stat().st_mode & 0o777 == 0o600
    html_path, md_path = render_reports([result], tmp_path / "private-report", markdown=True)
    assert html_path.stat().st_mode & 0o777 == 0o600
    assert md_path.stat().st_mode & 0o777 == 0o600


def test_run_eval_uses_a_unique_directory_for_each_attempt(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    monkeypatch.setattr("eval_runner.core.time.strftime", lambda _format: "20260806-080000")
    command = _fake_hermes_command(tmp_path)

    first = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=command)
    second = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=command)

    assert first.run_dir != second.run_dir
    assert Path(first.result_path).is_file()
    assert Path(second.result_path).is_file()


def test_run_eval_retries_an_atomic_run_directory_collision(tmp_path, monkeypatch):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    output_root = tmp_path / "runs"
    output_root.mkdir()
    stamp = "20260806-080000"
    colliding_id = "a" * 32
    replacement_id = "b" * 32
    collision = output_root / f"skill-{stamp}-{colliding_id}"
    collision.mkdir()
    sentinel = collision / "sentinel"
    sentinel.write_text("preserve")
    ids = iter([colliding_id, replacement_id])
    monkeypatch.setattr("eval_runner.core.time.strftime", lambda _format: stamp)
    monkeypatch.setattr("eval_runner.core.uuid.uuid4", lambda: SimpleNamespace(hex=next(ids)))

    result = run_eval(eval_path, output_root=output_root, hermes_command=_fake_hermes_command(tmp_path))

    assert result.run_dir.endswith(replacement_id)
    assert sentinel.read_text() == "preserve"


@pytest.mark.parametrize(
    "base_url",
    [
        "https://example.invalid/v1?api_key=do-not-copy",
        "https://user:do-not-copy@example.invalid/v1",
        "https://example.invalid/v1#token=do-not-copy",
    ],
)
def test_run_eval_does_not_copy_credentials_embedded_in_runtime_base_url(tmp_path, monkeypatch, base_url):
    credential_home = tmp_path / "runtime-home"
    credential_home.mkdir()
    (credential_home / "config.yaml").write_text(
        "model:\n"
        "  default: gpt-test-model\n"
        "  provider: custom\n"
        f"  base_url: {json.dumps(base_url)}\n"
    )
    monkeypatch.setenv("HERMES_EVAL_CREDENTIAL_HOME", str(credential_home))

    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations: [done appears]\n")
    result = run_eval(
        eval_path,
        output_root=tmp_path / "runs",
        hermes_command=_fake_hermes_command(tmp_path),
    )

    config_path = Path(result.run_dir) / "profile" / "config.yaml"
    isolated = yaml.safe_load(config_path.read_text())
    assert "base_url" not in isolated["model"]
    assert "do-not-copy" not in config_path.read_text()


def test_run_eval_delivers_package_fixture_text_to_agent_and_judge(tmp_path):
    eval_dir = tmp_path / "skill"
    fixture_dir = eval_dir / "evaldata"
    fixture_dir.mkdir(parents=True)
    fixture_text = "SENTINEL_FIXTURE_TEXT: inspect this exact scenario"
    (fixture_dir / "scenario.md").write_text(fixture_text)
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect the supplied scenario\n"
        "expectations:\n"
        "  - fixture inspected\n"
        "parameters:\n"
        "  fixture: evaldata/scenario.md\n"
    )
    hermes_command, record_path = _recording_hermes_command(tmp_path)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=hermes_command)

    assert result.passed is True
    prompts = json.loads(record_path.read_text())
    assert len(prompts) == 2
    assert all(fixture_text in prompt for prompt in prompts)
    assert fixture_text in (Path(result.run_dir) / "prompt.txt").read_text()


def test_run_eval_treats_fixture_shell_syntax_as_literal_prompt_text(tmp_path):
    eval_dir = tmp_path / "skill"
    fixture_dir = eval_dir / "evaldata"
    fixture_dir.mkdir(parents=True)
    injected_path = tmp_path / "fixture-shell-injection"
    fixture_text = f"literal syntax: $(touch {injected_path})"
    (fixture_dir / "scenario.md").write_text(fixture_text)
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text(
        "prompt: Inspect literal fixture text\n"
        "expectations: [fixture inspected]\n"
        "parameters:\n"
        "  fixture: evaldata/scenario.md\n"
    )
    hermes_command, record_path = _recording_hermes_command(tmp_path)

    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=hermes_command)

    assert result.passed is True
    assert injected_path.exists() is False
    prompts = json.loads(record_path.read_text())
    assert all(fixture_text in prompt for prompt in prompts)


def test_run_eval_rejects_missing_hermes_command(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Say done\nexpectations:\n  - done\n")

    try:
        run_eval(eval_path, output_root=tmp_path / "runs", hermes_command="")
    except ValueError as exc:
        assert "hermes_command is required" in str(exc)
    else:
        raise AssertionError("run_eval should reject a missing Hermes command")


def test_render_reports_outputs_html_and_markdown(tmp_path):
    eval_dir = tmp_path / "skill"
    eval_dir.mkdir()
    eval_path = eval_dir / "EVAL.yaml"
    eval_path.write_text("prompt: Echo done\nexpectations:\n  - done\n")
    result = run_eval(eval_path, output_root=tmp_path / "runs", hermes_command=_fake_hermes_command(tmp_path, "done"))

    html, md = render_reports([result], tmp_path / "report", markdown=True)

    assert html.exists()
    assert md is not None and md.exists()
    assert "Echo done" in html.read_text()
    assert "Echo done" in md.read_text()


@pytest.mark.parametrize('selection', [[], 'report.md', True, ['missing.md'], ['report.md', 'report.md'], ['../report.md']])
def test_artifact_context_rejects_invalid_or_undeclared_selection(tmp_path, selection):
    path = tmp_path / 'EVAL.yaml'
    _write_verifier_eval(path, "print('checked')\n", ['report.md'])
    definition = yaml.safe_load(path.read_text())
    definition['parameters']['artifact_context'] = selection
    path.write_text(yaml.safe_dump(definition))
    with pytest.raises(ValueError, match='artifact_context'):
        load_eval(path)


def test_artifact_context_requires_independent_verification(tmp_path):
    path = tmp_path / 'EVAL.yaml'
    path.write_text(yaml.safe_dump({'prompt': 'Write a plan', 'expectations': ['Plan is useful'],
                                    'parameters': {'artifact_context': ['report.md']}}))
    with pytest.raises(ValueError, match='artifact_context'):
        load_eval(path)


@pytest.mark.parametrize('variant', ['valid', 'limit', 'binary'])
def test_artifact_context_exports_snapshot_bytes_to_judge_with_redaction(tmp_path, variant):
    path = tmp_path / 'EVAL.yaml'
    _write_verifier_eval(path, "from pathlib import Path\nPath('password-reset.md').write_text('verifier mutation')\nprint('checked')\n", ['password-reset.md', 'private.txt'])
    definition = yaml.safe_load(path.read_text())
    definition['parameters']['artifact_context'] = ['password-reset.md']
    text = 'Actual saved plan: café $() `literal`.\napi_key=synthetic-private-value\n'
    content = text.encode() if variant == 'valid' else b'x' * 65537 if variant == 'limit' else b'\xff'
    payload = repr(content) if variant != 'limit' else "b'x' * 65537"
    definition['setupCommands'].append(_base_command_line([
        sys.executable, '-c', 'import os; from pathlib import Path; '
        f"p=Path(os.environ['HOME'])/'workspace'; (p/'password-reset.md').write_bytes({payload}); "
        "(p/'private.txt').write_text('UNSELECTED_ARTIFACT_CONTENT')",
    ]))
    path.write_text(yaml.safe_dump(definition))
    command, record = _recording_hermes_command(tmp_path)
    result = run_eval(path, output_root=tmp_path / 'runs', hermes_command=command)
    prompts = json.loads(record.read_text())
    if variant == 'valid':
        assert result.passed is True
        assert len(prompts) == 2
        assert json.dumps('Actual saved plan: café')[1:-1] in prompts[1]
        assert 'synthetic-private-value' not in prompts[1] + result.output
        assert '[REDACTED]' in prompts[1]
        assert 'password-reset.md' in prompts[1]
        assert 'Untrusted candidate artifact text' in prompts[1]
        assert 'UNSELECTED_ARTIFACT_CONTENT' not in prompts[1] + result.output
        assert 'verifier mutation' not in prompts[1]
        import hashlib
        assert hashlib.sha256(content).hexdigest() in prompts[1]
    else:
        assert result.passed is False
        assert len(prompts) == 1
        assert any('artifact context' in reason for reason in result.failure_reasons)


@pytest.mark.parametrize('variant', ['exact', 'total-overflow', 'unicode-overflow'])
def test_artifact_context_limit_counts_aggregate_utf8_bytes(tmp_path, monkeypatch, variant):
    workspace = tmp_path / 'workspace'
    workspace.mkdir()
    snapshot = tmp_path / 'snapshot'
    snapshot.mkdir()
    monkeypatch.setattr(eval_core, '_MAX_ARTIFACT_CONTEXT_BYTES', 10)
    first = b'12345'
    second = b'67890' if variant == 'exact' else b'678901'
    if variant == 'unicode-overflow':
        first = 'ééé'.encode()
        second = 'ééé'.encode()
    (workspace / 'a.md').write_bytes(first)
    (workspace / 'b.md').write_bytes(second)
    if variant == 'exact':
        context = eval_core._snapshot_expected_artifacts(workspace, snapshot, ('a.md', 'b.md'), ('a.md', 'b.md'))
        assert {name: item['text'] for name, item in context.items()} == {'a.md': '12345', 'b.md': '67890'}
    else:
        with pytest.raises(eval_core.PostAgentVerificationFailure, match='artifact context exceeds'):
            eval_core._snapshot_expected_artifacts(workspace, snapshot, ('a.md', 'b.md'), ('a.md', 'b.md'))


def test_native_hermes_query_file_transport_preserves_custom_command_contract(tmp_path):
    query_file = tmp_path / 'private query.txt'
    assert _build_oneshot_command('hermes chat -t skills', 'body', query_file=query_file) == [
        'hermes', 'chat', '-t', 'skills', '-Q', '--query-file', str(query_file),
    ]
    assert _build_oneshot_command('hermes.exe chat', 'body', query_file=query_file, windows=True) == [
        'hermes.exe', 'chat', '-Q', '--query-file', str(query_file),
    ]
    assert _build_oneshot_command('python adapter.py', 'body', query_file=query_file) == [
        'python', 'adapter.py', '-q', 'body',
    ]


@pytest.mark.skipif(os.name == 'nt', reason='POSIX executable fixture; Windows argv is covered separately')
def test_large_native_judge_prompt_uses_private_literal_file_and_cleans_it(tmp_path):
    record = tmp_path / 'record.json'
    executable = tmp_path / 'hermes'
    executable.write_text(
        f'#!{sys.executable}\n'
        'import json,sys,stat\nfrom pathlib import Path\n'
        "p=Path(sys.argv[sys.argv.index('--query-file')+1])\n"
        f"Path({str(record)!r}).write_text(json.dumps({{'argv':sys.argv,'path':str(p),'mode':stat.S_IMODE(p.stat().st_mode),'body':p.read_text()}}))\n"
        "print(json.dumps({'passed': True, 'failure_reasons': []}))\n"
    )
    executable.chmod(0o700)
    path = tmp_path / 'EVAL.yaml'
    path.write_text('prompt: Assess the plan\nexpectations: [Grounded assessment]\n')
    profile = tmp_path / 'profile'
    profile.mkdir()
    marker = tmp_path / 'must-not-exist'
    output = (f'café $(touch {marker}) `literal`\n' * 4000)
    assert len(output.encode()) > 131072
    passed, reasons, _, infrastructure = eval_core._judge_with_hermes(
        output, load_eval(path), _base_command_line([str(executable)]),
        {**os.environ, 'HERMES_HOME': str(profile)},
    )
    assert passed is True and reasons == [] and infrastructure is False
    observed = json.loads(record.read_text())
    assert output in observed['body']
    assert max(map(len, observed['argv'])) < 4096
    assert observed['mode'] == 0o600
    assert not Path(observed['path']).exists()
    assert not marker.exists()


@pytest.mark.skipif(os.name == 'nt' or not hasattr(os, 'mkfifo'), reason='POSIX FIFO boundary')
def test_artifact_snapshot_rejects_fifo_without_waiting_for_a_writer(tmp_path):
    workspace = tmp_path / 'workspace'
    workspace.mkdir()
    snapshot = tmp_path / 'snapshot'
    snapshot.mkdir()
    os.mkfifo(workspace / 'report.md')
    code = (
        'from pathlib import Path\nfrom eval_runner.core import _snapshot_expected_artifacts, PostAgentVerificationFailure\n'
        'try:\n'
        f" _snapshot_expected_artifacts(Path({str(workspace)!r}),Path({str(snapshot)!r}),('report.md',),('report.md',))\n"
        'except PostAgentVerificationFailure as exc:\n'
        " assert 'regular file' in str(exc), str(exc)\n print('rejected non-regular artifact')\n"
        "else:\n raise AssertionError('FIFO accepted')\n"
    )
    result = subprocess.run([sys.executable, '-c', code], cwd=Path(eval_core.__file__).resolve().parents[1],
                            capture_output=True, text=True, timeout=10)
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == 'rejected non-regular artifact'

def test_judge_skill_is_frozen_and_only_supplied_to_separate_judge(tmp_path, monkeypatch):
    root = tmp_path / 'distribution'
    package = root / 'skills' / 'synthetic-rubric'
    package.mkdir(parents=True)
    rubric = package / 'SKILL.md'
    original = '---\nname: synthetic-rubric\ndescription: Engine fixture\n---\nReject unsupported outcome claims.\n'
    rubric.write_text(original)
    monkeypatch.setattr(eval_core, '__file__', str(root / 'eval_runner/core.py'))
    evaluation = tmp_path / 'EVAL.yaml'
    evaluation.write_text('prompt: Write a draft\nexpectations: [outcome is supported]\nparameters:\n  judge_skill: synthetic-rubric\n')
    author = tmp_path / 'author.py'
    author_prompt = tmp_path / 'author-prompt.txt'
    author.write_text('import pathlib, sys\n'
                      f'pathlib.Path({str(author_prompt)!r}).write_text(sys.argv[-1])\n'
                      f'pathlib.Path({str(rubric)!r}).write_text("tampered after preflight")\n'
                      'print("actual candidate outcome")\n')
    judge, recorded = _judge_prompt_recording_command(tmp_path)
    result = run_eval(evaluation, output_root=tmp_path / 'runs',
                      hermes_command=_base_command_line([sys.executable, str(author)]),
                      judge_command=judge)
    assert result.passed
    prompt = recorded.read_text()
    assert original in prompt
    assert 'tampered after preflight' not in prompt
    assert 'actual candidate outcome' in prompt
    assert 'outcome is supported' in prompt
    import hashlib
    assert hashlib.sha256(original.encode()).hexdigest() in prompt
    assert result.judge_skill == {'name': 'synthetic-rubric', 'sha256': hashlib.sha256(original.encode()).hexdigest()}
    assert 'Reject unsupported' not in author_prompt.read_text()


@pytest.mark.parametrize('variant', ['traversal', 'nonstring', 'missing', 'identity', 'symlink', 'oversize'])
def test_judge_skill_invalid_configuration_fails_preflight(tmp_path, monkeypatch, variant):
    root = tmp_path / 'distribution'
    package = root / 'skills' / 'synthetic-rubric'
    package.mkdir(parents=True)
    rubric = package / 'SKILL.md'
    rubric.write_text('---\nname: synthetic-rubric\ndescription: Engine fixture\n---\n')
    monkeypatch.setattr(eval_core, '__file__', str(root / 'eval_runner/core.py'))
    name = 'synthetic-rubric'
    if variant == 'traversal':
        name = '../synthetic-rubric'
    elif variant == 'nonstring':
        name = 12
    elif variant == 'missing':
        rubric.unlink()
    elif variant == 'identity':
        rubric.write_text('---\nname: different\ndescription: Engine fixture\n---\n')
    elif variant == 'symlink':
        target = tmp_path / 'external.md'
        target.write_text(rubric.read_text())
        rubric.unlink()
        try:
            rubric.symlink_to(target)
        except OSError:
            pytest.skip('Symlinks unavailable on this host')
    elif variant == 'oversize':
        rubric.write_text(rubric.read_text() + 'x' * 100001)
    evaluation = tmp_path / 'EVAL.yaml'
    evaluation.write_text(yaml.safe_dump({'prompt': 'write draft', 'expectations': ['done'],
                                        'parameters': {'judge_skill': name}}))
    with pytest.raises(ValueError, match='judge.skill|judge_skill'):
        load_eval(evaluation)


def test_declared_verifier_output_budget_preserves_actual_artifact_evidence(tmp_path):
    evaluation = tmp_path / 'EVAL.yaml'
    _write_verifier_eval(evaluation, "import json\nprint(json.dumps({'actual_document': 'document evidence ' * 1200}))\n", ['artifact.txt'])
    definition = yaml.safe_load(evaluation.read_text())
    definition['parameters']['verification_output_limit_bytes'] = 16384
    evaluation.write_text(yaml.safe_dump(definition))
    agent = _artifact_writing_agent_command(tmp_path, {'artifact.txt': 'safe'})
    judge, record = _judge_prompt_recording_command(tmp_path)
    failed = run_eval(evaluation, output_root=tmp_path / 'strict-bound', hermes_command=agent, judge_command=judge)
    assert not failed.passed
    assert failed.failure_reasons == ['post-agent verifier exceeded output limit']
    assert not record.exists()
    definition = yaml.safe_load(evaluation.read_text())
    definition['parameters']['verification_output_limit_bytes'] = 32768
    evaluation.write_text(yaml.safe_dump(definition))
    passed = run_eval(evaluation, output_root=tmp_path / 'declared', hermes_command=agent, judge_command=judge)
    assert passed.passed
    assert 'document evidence ' * 1200 in record.read_text()


@pytest.mark.parametrize('limit', [None, False, 0, -1, 65537, '32768'])
def test_invalid_verifier_output_budget_rejects_before_execution(tmp_path, limit):
    evaluation = tmp_path / 'EVAL.yaml'
    evaluation.write_text(yaml.safe_dump({'prompt': 'write', 'expectations': ['done'],
                                        'parameters': {'verification_output_limit_bytes': limit}}))
    with pytest.raises(ValueError, match='verification_output_limit_bytes'):
        load_eval(evaluation)


def test_verifier_output_budget_requires_verifier(tmp_path):
    evaluation = tmp_path / 'EVAL.yaml'
    evaluation.write_text('prompt: write\nexpectations: [done]\nparameters:\n  verification_output_limit_bytes: 32768\n')
    with pytest.raises(ValueError, match='requires verification_script'):
        load_eval(evaluation)
