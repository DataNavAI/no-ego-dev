"""Canonical all-package/subset evaluation with private, atomic JSON history."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import shutil
import subprocess
import tempfile
import time
import uuid

import yaml

from .artifacts import render_summary, require_result_volume
from .container import ROOT, run_container
from .core import _eval_package_dir, _write_private_text, eval_case_ids, load_eval


SUITE_TIMEOUT = json.loads(Path(__file__).with_name("timeouts.json").read_text())["suite_seconds"]

def select_evals(paths=(), skills=(), root=ROOT):
    packages = [p.parent for p in (root / "skills").rglob("SKILL.md")]
    candidates = [p for p in (root / "skills").rglob("*")
                  if p.name.upper().startswith("EVAL") and p.suffix.lower() in {".yaml", ".yml"}]
    if any(p.is_symlink() for p in candidates):
        raise ValueError("Evaluation files must not be symlinks")
    if any(p.name != "EVAL.yaml" or p.parent not in packages for p in candidates):
        raise ValueError("Only a canonical root EVAL.yaml beside SKILL.md is allowed")
    inventory = sorted(p.resolve() for p in candidates)
    if not inventory:
        raise ValueError("No skill evaluations found")
    requested = list(paths)
    for value in skills:
        for name in value.split(","):
            if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", name):
                raise ValueError("Invalid skill selector")
            requested.append(root / "skills" / name)
    if not requested:
        if any(not (package / "EVAL.yaml").is_file() for package in packages):
            raise ValueError("Canonical skill missing EVAL.yaml; all-skill evaluation is incomplete")
    selected = set()
    for raw in requested:
        path = Path(raw).expanduser()
        path = (root / path).resolve() if not path.is_absolute() else path.resolve()
        if path != root / "skills" and root / "skills" not in path.parents:
            raise ValueError("Select evaluations inside the skills tree")
        matches = [item for item in inventory if item == path or path in item.parents]
        if not matches or path == root:
            raise ValueError("Every selector must match a skill evaluation")
        selected.update(matches)
    result = sorted(selected) if requested else inventory
    for filename in result:
        owner = _eval_package_dir(filename)
        if root / "skills" not in owner.parents or not (owner / "SKILL.md").is_file():
            raise ValueError("Every evaluation must belong to a skill under skills/")
    return result


def select_cases(paths, cases=()):
    requested = set()
    for raw in cases:
        values = raw.split(",")
        if any(not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value) or len(value) > 64 for value in values):
            raise ValueError("Invalid case selector")
        requested.update(values)
    targets = [(path, identity) for path in paths for identity in eval_case_ids(path)]
    if requested - {identity for _, identity in targets}:
        raise ValueError("Every case selector must match")
    return [(path, identity) for path, identity in targets if not requested or identity in requested]


def source_identity(root):
    def git(*args):
        return subprocess.run([shutil.which("git"), "-C", str(root), *args], capture_output=True, text=True,  # noqa: S603 -- fixed Git operations, no shell
                              check=True, timeout=30).stdout.strip()
    sha = git("rev-parse", "HEAD")
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("Exact source commit required")
    return sha, bool(git("status", "--porcelain"))


def now():
    return datetime.now(timezone.utc).isoformat()


def persist(summary, directory):
    require_result_volume()
    _write_private_text(directory / "summary.json", json.dumps(summary, indent=2) + "\n")
    _write_private_text(directory / "summary.html", render_summary(summary))


def run_suite(paths, output_root, options, *, root=ROOT, execute=run_container, clock=time.monotonic,
              identity=source_identity, save=persist, suite_timeout=SUITE_TIMEOUT, cases=()):
    require_result_volume()
    targets = select_cases(paths, cases)
    output_root = Path(output_root).expanduser().resolve()
    if output_root == root or root in output_root.parents:
        raise ValueError("Evaluation results must stay outside the checkout")
    output_root.mkdir(mode=0o700, parents=True, exist_ok=True)
    directory = output_root / ("suite-" + uuid.uuid4().hex)
    directory.mkdir(mode=0o700)
    commit, dirty = identity(root)
    config_root = options.get("credential_home") or root
    model = yaml.safe_load((Path(config_root) / "config.yaml").read_text())["model"]
    provider = options.get("provider") or model["provider"]
    selected_model = options.get("model") or model["default"]
    if not isinstance(provider, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", provider):
        raise ValueError("Invalid provider")
    if not isinstance(selected_model, str) or not re.fullmatch(r"[a-zA-Z0-9_./:@+-]{1,256}", selected_model):
        raise ValueError("Invalid model")
    summary = {"schema": 1, "run_id": directory.name, "commit": commit, "dirty": dirty,
               "started_at": now(), "finished_at": None, "status": "running",
               "provider": provider, "model": selected_model, "evaluations": []}
    # Only bounded identifiers enter published metadata; never environment contents.
    for name in ("GITHUB_RUN_ID", "GITHUB_RUN_ATTEMPT"):
        if re.fullmatch(r"[0-9]{1,24}", os.environ.get(name, "")):
            summary[name.lower()] = os.environ[name]
    for filename, case_id in targets:
        package = filename.relative_to(root).as_posix()
        digest = hashlib.sha256()
        owner = _eval_package_dir(filename)
        for source in sorted(owner.rglob("*")):
            if source.is_symlink():
                raise ValueError("Evaluation packages cannot contain symlinks")
            if source.is_file():
                digest.update(source.relative_to(owner).as_posix().encode() + b"\0")
                digest.update(source.read_bytes())
        summary["evaluations"].append({"package": package, "package_sha256": digest.hexdigest(),
                                       "status": "not_run", "exit_code": None, "elapsed_seconds": 0,
                                       **({"case_id": case_id} if case_id is not None else {})})
    save(summary, directory)  # Persistence must work before starting model inference.
    started = clock()
    current = None
    code = 3
    try:
        if not any(options.get(key) for key in ("env_file", "credential_home", "credential_file")):
            raise ValueError("Private provider credential source required")
        for (filename, case_id), current in zip(targets, summary["evaluations"], strict=True):
            remaining = suite_timeout - (clock() - started)
            if remaining < 1:
                break
            current.update(status="running", started_at=now())
            save(summary, directory)
            item_started = clock()
            try:
                declared_budget = load_eval(filename, case_id=case_id).parameters.get("timeout_seconds", 600)
                item_options = {**options, "timeout": min(options.get("timeout", declared_budget), int(remaining))}
                if case_id is not None:
                    item_options["case_id"] = case_id
                result_code, reports = execute(filename, directory, **item_options)
                current.update(exit_code=result_code, status={0: "passed", 2: "failed", 130: "interrupted"}.get(result_code, "infrastructure_failed"))
                receipt_path = reports / "receipt.json"
                if receipt_path.is_file():
                    receipt = json.loads(receipt_path.read_text())
                    image = receipt.get("image_id", "")
                    if re.fullmatch(r"sha256:[a-f0-9]{64}", image):
                        current["image_id"] = image
                    current["cleanup_verified"] = receipt.get("cleanup_verified") is True
                result_path = reports / "result.json"
                if result_path.is_file():
                    counts = json.loads(result_path.read_text()).get("token_counts", {})
                    current["token_counts"] = {key: counts[key] for key in
                                               ("prompt_tokens", "completion_tokens", "total_tokens")
                                               if type(counts.get(key)) is int and 0 <= counts[key] <= 10**12}
            except (KeyboardInterrupt, InterruptedError):
                raise
            except Exception:
                current.update(exit_code=3, status="infrastructure_failed")
            finally:
                current.update(elapsed_seconds=round(clock() - item_started, 3), finished_at=now())
            save(summary, directory)
            if current["exit_code"] == 130:
                raise KeyboardInterrupt
        states = {item["status"] for item in summary["evaluations"]}
        code = 0 if states == {"passed"} else 2 if states <= {"passed", "failed"} else 3
        summary["status"] = {0: "passed", 2: "failed", 3: "infrastructure_failed"}[code]
    except (KeyboardInterrupt, InterruptedError):
        if current and current["status"] == "running":
            current.update(status="interrupted", exit_code=130)
        summary["status"], code = "interrupted", 130
    except Exception:
        summary["status"], code = "infrastructure_failed", 3
    finally:
        summary["finished_at"] = now()
        save(summary, directory)
    return code, directory


def main(argv=None):
    parser = argparse.ArgumentParser(description="All NED skill-tree evals, or selected packages; real model costs apply")
    parser.add_argument("paths", nargs="*")
    parser.add_argument("--skill", action="append", default=[])
    parser.add_argument("--case", action="append", default=[])
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--output-root", type=Path, default=Path(tempfile.gettempdir()) / "ned-eval-runs")
    credentials = parser.add_mutually_exclusive_group()
    for option in ("env-file", "credential-home", "credential-file"):
        credentials.add_argument("--" + option, type=Path)
    for option in ("context", "image", "provider", "model", "base-url"):
        parser.add_argument("--" + option)
    parser.add_argument("--timeout", type=int, help="Override each selected case budget in seconds")
    parser.add_argument("--suite-timeout", type=int, default=SUITE_TIMEOUT)
    args = parser.parse_args(argv)
    if (args.timeout is not None and not 1 <= args.timeout <= 7200) or not 1 <= args.suite_timeout <= SUITE_TIMEOUT:
        parser.error(f"Package timeout must be 1..7200s and suite timeout 1..{SUITE_TIMEOUT}s")
    def interrupt(_signum, _frame):
        raise InterruptedError
    handlers = {name: signal.signal(name, interrupt) for name in (signal.SIGINT, signal.SIGTERM)}
    try:
        paths = select_evals(args.paths, args.skill)
        targets = select_cases(paths, args.case)
        if args.list:
            print("\n".join(filename.relative_to(ROOT).as_posix() + ("#" + case_id if case_id else "") for filename, case_id in targets))
            return 0
        options = {key: value for key, value in vars(args).items() if key in
                   ("env_file", "credential_home", "credential_file", "context", "image", "provider", "model", "base_url", "timeout") and value is not None}
        if not any(options.get(key) for key in ("env_file", "credential_home", "credential_file")) and os.environ.get("NED_EVAL_CREDENTIAL_FILE"):
            options["credential_file"] = Path(os.environ["NED_EVAL_CREDENTIAL_FILE"])
        code, directory = run_suite(paths, args.output_root, options, suite_timeout=args.suite_timeout, cases=args.case)
        print(json.dumps({"exit_code": code, "summary_directory": str(directory)}))
        return code
    except Exception:
        print("Evaluation suite failed; no pass claimed. Check selectors, private credentials and external result storage.")
        return 3
    finally:
        for name, handler in handlers.items():
            signal.signal(name, handler)


if __name__ == "__main__":
    raise SystemExit(main())
