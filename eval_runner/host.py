"""Owned local daily eval computation; only public summaries are sent to GitHub."""
from __future__ import annotations

import argparse
import base64
from contextlib import ExitStack, contextmanager
from datetime import datetime, timezone
import fcntl
import json
import math
import os
from pathlib import Path
import plistlib
import re
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import time
import uuid

from .artifacts import pack_summary, validate_summary

MODEL_PROCESS_TIMEOUT = json.loads(Path(__file__).with_name("timeouts.json").read_text())["host_seconds"]

LABEL = "app.datanav.ned-daily-evals"
OWNER = "ned.daily-evals.v1"
REPO = "DataNavAI/no-ego-dev"
VOLUME = Path("/Volumes/Agent")
DEFAULT_STATE = VOLUME / "Codex/runtime/ned-daily-evals"
DEFAULT_CHECKOUT = VOLUME / "Codex/worktrees/daily-evals/no-ego-dev"


def stamp():
    return datetime.now(timezone.utc).isoformat()


def private_json(filename, value):
    filename = Path(filename)
    if VOLUME in filename.absolute().parents:
        require_volume()
    filename.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd, temporary = tempfile.mkstemp(dir=filename.parent, prefix=".ned-")
    try:
        with os.fdopen(fd, "w") as handle:
            json.dump(value, handle, indent=2, allow_nan=False)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, filename)
    finally:
        Path(temporary).unlink(missing_ok=True)


def private_file(filename):
    info = Path(filename).lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_size > 2_000_000 or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("Private current-user regular file required")


def command(argv, *, cwd=None, input=None, timeout=120, env=None):
    executable = shutil.which(str(argv[0]))
    if not executable:
        raise RuntimeError("Required local command unavailable")
    if Path(executable).name == "gh":
        env = {**os.environ, **(env or {}), "GH_HOST": "github.com"}
        env.pop("GH_TOKEN", None)
        env.pop("GITHUB_TOKEN", None)
    result = subprocess.run([executable, *map(str, argv[1:])], cwd=cwd, input=input,  # noqa: S603 -- fixed executable/argv boundaries, no shell or credential values
                            capture_output=True, text=True, timeout=timeout, check=False, env=env)
    if result.returncode:
        raise RuntimeError("Local operation failed; private provider output suppressed")
    return result.stdout.strip()


def require_volume():
    if not VOLUME.is_mount() or not os.access(VOLUME, os.W_OK):
        raise RuntimeError("External project volume unavailable; no fallback allowed")


def validate_config(config):
    if not isinstance(config, dict):
        raise ValueError("Daily configuration must be an object")
    if config.get("owner") != OWNER or config.get("repository") != REPO:
        raise ValueError("Unknown daily eval ownership")
    for key in ("state_root", "checkout", "source_repo", "auth_home", "python", "hermes"):
        if not isinstance(config.get(key), str) or not Path(config[key]).is_absolute():
            raise ValueError("Absolute daily eval paths required")
    state, checkout = Path(config["state_root"]), Path(config["checkout"])
    if not re.fullmatch(re.escape(OWNER) + r":[a-f0-9]{32}", config.get("checkout_owner", "")):
        raise ValueError("Daily checkout ownership record required")
    source = Path(config["source_repo"])
    if source == state or source in state.parents or any((parent / ".git").exists() for parent in (state, *state.parents)):
        raise ValueError("Runtime results must remain outside repositories")
    if not re.fullmatch(r"[a-zA-Z0-9_.-]{1,128}", config.get("docker_context", "")):
        raise ValueError("Explicit local Docker context required")
    if state == checkout or state in checkout.parents or checkout in state.parents:
        raise ValueError("Runtime state and source checkout must be isolated")
    if VOLUME not in state.parents or VOLUME not in checkout.parents:
        raise ValueError("Daily source and state must remain on the external project volume")
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", config.get("github_login", "")):
        raise ValueError("Expected GitHub identity required")
    if not re.fullmatch(r"[a-zA-Z0-9_./:@+-]{1,256}", config.get("model", "")):
        raise ValueError("Explicit model required")
    return config


def load_config(filename):
    private_file(filename)
    return validate_config(json.loads(Path(filename).read_text()))


@contextmanager
def owned_lock(state):
    state = Path(state)
    if VOLUME in state.absolute().parents:
        require_volume()
    state.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd = os.open(state / "worker.lock", os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield
    finally:
        os.close(fd)


def github_identity(config, call=command):
    if call(["gh", "api", "user", "--jq", ".login"]) != config["github_login"]:
        raise RuntimeError("Wrong GitHub identity; no dispatch authorized")
    if json.loads(call(["gh", "repo", "view", REPO, "--json", "nameWithOwner"]))["nameWithOwner"] != REPO:
        raise RuntimeError("Wrong result repository")


def prepare_checkout(config, call=command):
    require_volume()
    source, checkout = Path(config["source_repo"]), Path(config["checkout"])
    remote = call(["git", "-C", source, "remote", "get-url", "origin"])
    if remote not in {"https://github.com/DataNavAI/no-ego-dev.git", "https://github.com/DataNavAI/no-ego-dev", "git@github.com:DataNavAI/no-ego-dev.git"}:
        raise ValueError("Daily source is not the authorized NED repository")
    call(["git", "-C", source, "fetch", "origin", "main"])
    revision = call(["git", "-C", source, "rev-parse", "origin/main"])
    if not re.fullmatch(r"[a-f0-9]{40}", revision):
        raise ValueError("Immutable main revision required")
    if checkout.exists():
        actual = Path(call(["git", "-C", checkout, "rev-parse", "--show-toplevel"])).resolve()
        common = call(["git", "-C", checkout, "rev-parse", "--path-format=absolute", "--git-common-dir"])
        expected = call(["git", "-C", source, "rev-parse", "--path-format=absolute", "--git-common-dir"])
        lock = Path(call(["git", "-C", checkout, "rev-parse", "--absolute-git-dir"])) / "locked"
        if not lock.is_file() or lock.read_text().strip() != config["checkout_owner"]:
            raise ValueError("Daily checkout ownership lock missing; no update allowed")
        if actual != checkout.resolve() or common != expected or call(["git", "-C", checkout, "status", "--porcelain"]):
            raise ValueError("Dirty or foreign daily checkout; no overwrite allowed")
        call(["git", "-C", checkout, "checkout", "--detach", revision])
    else:
        require_volume()
        checkout.parent.mkdir(parents=True, exist_ok=True)
        call(["git", "-C", source, "worktree", "add", "--detach", "--lock", "--reason", config["checkout_owner"], checkout, revision])
    return revision


def _selected_token(home):
    filename = Path(home) / "auth.json"
    private_file(filename)
    data = json.loads(filename.read_text())
    entries = data.get("credential_pool", {}).get("openai-codex", [])
    if len(entries) > 1:
        raise ValueError("Ambiguous local OpenAI account; select one before daily operation")
    entry = entries[0] if entries else data.get("providers", {}).get("openai-codex", {}).get("tokens", {})
    if entry.get("last_error_code") == 429 and entry.get("last_error_reset_at", 0) > time.time():
        raise ValueError("Local provider quota cooldown remains active")
    token = entry.get("access_token")
    if not isinstance(token, str) or len(token) > 16384:
        raise ValueError("Local OpenAI access credential unavailable")
    try:
        parts = token.split(".")
        if len(parts) != 3 or not all(parts):
            raise ValueError("Malformed JWT")
        claims = json.loads(base64.urlsafe_b64decode(parts[1] + "==="))
    except (ValueError, IndexError):
        raise ValueError("Malformed local access credential") from None
    expiry = claims.get("exp")
    if type(expiry) not in (int, float) or not math.isfinite(expiry) or not isinstance(claims.get("sub"), str):
        raise ValueError("Bounded local token lifetime required")
    return token, expiry, claims.get("sub")


@contextmanager
def access_credential(config, call=command):
    home = Path(config["auth_home"])
    if home.is_symlink():
        raise ValueError("Local auth home must not be a symlink")
    token, expiry, subject = _selected_token(home)
    if expiry - time.time() < 21600:
        # The official client retains and rotates refresh state on this host.
        # No refresh credential is copied into containers or sent to GitHub.
        refresh_env = {**os.environ, "HERMES_HOME": str(home)}
        refresh_env.pop("HERMES_PROFILE", None)
        call([config["hermes"], "auth", "refresh", "openai-codex"], timeout=90, env=refresh_env)
        token, expiry, refreshed_subject = _selected_token(home)
        if subject != refreshed_subject or expiry - time.time() < 21600:
            raise ValueError("Local refresh did not preserve the selected usable account")
    state = Path(config["state_root"])
    with tempfile.TemporaryDirectory(prefix="provider-", dir=state) as temporary:
        filename = Path(temporary) / "access.json"
        private_json(filename, {"providers": {"openai-codex": {"auth_mode": "chatgpt", "tokens": {"access_token": token}}}})
        yield filename


def upload_summary(config, filename, *, call=command, clock=time.monotonic, pause=time.sleep, wait_seconds=300):
    filename = Path(filename)
    if filename.is_symlink():
        raise ValueError("Result file must not be a symlink")
    filename = filename.resolve()
    if Path(config["state_root"]).resolve() not in filename.parents:
        raise ValueError("Only owned local result files may be uploaded")
    private_file(filename)
    summary = validate_summary(json.loads(filename.read_text()))
    bundle = pack_summary(summary)
    run_id = summary["run_id"]
    receipt_path = filename.parent / "upload.json"
    receipt = {"run_id": run_id}
    if receipt_path.exists():
        private_file(receipt_path)
        previous = json.loads(receipt_path.read_text())
        receipt = {key: previous[key] for key in ("status", "run_id", "last_attempt", "last_checked_at", "dispatch_attempts") if key in previous}
        if receipt.get("run_id") != run_id:
            raise ValueError("Outbox identity mismatch")
    receipt["last_checked_at"] = stamp()
    private_json(receipt_path, receipt)
    github_identity(config, call)
    rows = json.loads(call(["gh", "run", "list", "-R", REPO, "--workflow", "daily-evals.yml", "--event", "workflow_dispatch", "--limit", "100", "--json", "databaseId,displayTitle,status,conclusion,url"]))
    matching = [row for row in rows if row["displayTitle"] == "NED eval results " + run_id]
    if len(matching) > 1:
        raise RuntimeError("Ambiguous existing upload; no duplicate dispatch authorized")
    if not matching:
        if receipt.get("status") in {"dispatching", "dispatch_unknown"}:
            age = time.time() - datetime.fromisoformat(receipt["last_attempt"]).timestamp()
            if age < 600 or receipt.get("dispatch_attempts", 1) >= 2:
                raise RuntimeError("Dispatch uncertain; inspect GitHub before retrying")
        receipt = {"status": "dispatching", "run_id": run_id, "last_attempt": stamp(), "dispatch_attempts": receipt.get("dispatch_attempts", 0) + 1}
        private_json(receipt_path, receipt)
        try:
            call(["gh", "workflow", "run", "daily-evals.yml", "-R", REPO, "--ref", "main", "--json"],
                 input=json.dumps({"run_id": run_id, "result_bundle": bundle}))
        except Exception:
            receipt["status"] = "dispatch_unknown"
            private_json(receipt_path, receipt)
            raise RuntimeError("Upload dispatch unconfirmed; local outbox retained") from None
    deadline = clock() + wait_seconds
    while clock() < deadline:
        if matching:
            row = matching[0]
            result = json.loads(call(["gh", "run", "view", str(row["databaseId"]), "-R", REPO, "--json", "status,conclusion,url"]))
            if result["status"] == "completed":
                artifacts = json.loads(call(["gh", "api", f"repos/{REPO}/actions/runs/{row['databaseId']}/artifacts"]))["artifacts"]
                found = [item for item in artifacts if item["name"] == "ned-evals-" + run_id and not item["expired"] and item["size_in_bytes"] > 0]
                if len(found) != 1:
                    receipt.update(status="upload_failed", github_run_id=row["databaseId"], url=result["url"], last_checked_at=stamp())
                    private_json(receipt_path, receipt)
                    raise RuntimeError("GitHub upload completed without the expected artifact; outbox retained")
                if not re.fullmatch(r"https://github.com/DataNavAI/no-ego-dev/actions/runs/[0-9]+", result["url"]):
                    raise ValueError("Unexpected artifact URL")
                receipt.update(status="stored", github_run_id=row["databaseId"], url=result["url"], artifact_id=found[0]["id"], conclusion=result["conclusion"], stored_at=stamp())
                private_json(receipt_path, receipt)
                return receipt
        pause(3)
        rows = json.loads(call(["gh", "run", "list", "-R", REPO, "--workflow", "daily-evals.yml", "--event", "workflow_dispatch", "--limit", "100", "--json", "databaseId,displayTitle,status,conclusion,url"]))
        matching = [row for row in rows if row["displayTitle"] == "NED eval results " + run_id]
        if len(matching) > 1:
            raise RuntimeError("Ambiguous upload identity")
    raise RuntimeError("GitHub result upload still pending; local outbox retained")


def model_process(argv, *, cwd, env, timeout=MODEL_PROCESS_TIMEOUT):
    process = subprocess.Popen(argv, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)  # noqa: S603 -- fixed local Python module, credentials passed only by private file path
    try:
        process.communicate(timeout=timeout)
        return process.returncode
    except BaseException:
        try:
            os.killpg(process.pid, signal.SIGTERM)
            process.communicate(timeout=90)
        except subprocess.TimeoutExpired:
            os.killpg(process.pid, signal.SIGKILL)
            process.communicate(timeout=15)
        except ProcessLookupError:
            pass
        raise


def run_daily(config, skills=(), *, call=command, execute=model_process):
    require_volume()
    state = Path(config["state_root"])
    with owned_lock(state):
        private_json(state / "status.json", {"status": "starting", "started_at": stamp()})
        try:
            github_identity(config, call)
        except Exception:
            private_json(state / "status.json", {"status": "infrastructure_failed", "stage": "github_identity", "finished_at": stamp(), "exit_code": 3})
            raise
        pending = []
        for existing in (state / "runs").glob("host-*/suite-*/summary.json"):
            uploaded = existing.parent / "upload.json"
            try:
                previous = json.loads(uploaded.read_text()) if uploaded.exists() else {}
                if previous.get("status") != "stored":
                    pending.append((previous.get("last_checked_at", ""), existing))
            except (OSError, ValueError):
                continue
        outbox_pending = 0
        for _checked_at, existing in sorted(pending)[:3]:
            try:
                upload_summary(config, existing, call=call, wait_seconds=30)
            except Exception:
                outbox_pending += 1  # Retain old results without replaying models or starving today's run.
        try:
            revision = prepare_checkout(config, call)
        except Exception:
            private_json(state / "status.json", {"status": "infrastructure_failed", "stage": "source_checkout", "finished_at": stamp(), "exit_code": 3})
            raise
        checkout = Path(config["checkout"])
        output = state / "runs" / ("host-" + uuid.uuid4().hex)
        require_volume()
        output.mkdir(mode=0o700, parents=True)
        status = {"status": "running", "commit": revision, "started_at": stamp(), "output": str(output), "older_uploads_pending": outbox_pending}
        private_json(state / "status.json", status)
        args = ["npm", "run", "eval", "--", "--context", config["docker_context"], "--provider", "openai-codex", "--model", config["model"], "--output-root", str(output)]
        for skill in skills:
            args += ["--skill", skill]
        env = {**os.environ, "PATH": str(Path(config["python"]).parent) + os.pathsep + os.environ.get("PATH", "")}
        env["NED_EVAL_REQUIRED_VOLUME"] = str(VOLUME)
        env.pop("NED_EVAL_CREDENTIAL_FILE", None)
        env.pop("NODE_TEST_CONTEXT", None)
        code = 3
        try:
            with ExitStack() as cleanup:
                credential = None
                try:
                    endpoint = json.loads(call(["docker", "context", "inspect", config["docker_context"], "--format", "{{json .Endpoints.docker.Host}}"] ))
                    if not isinstance(endpoint, str) or not endpoint.startswith("unix://"):
                        raise ValueError("Daily model execution must use this host's Docker daemon")
                    credential = cleanup.enter_context(access_credential(config, call))
                except InterruptedError:
                    raise
                except (ValueError, OSError, RuntimeError, KeyError, TypeError):
                    status["auth_or_runtime_status"] = "unavailable"
                selected_args = args + (["--credential-file", str(credential)] if credential else [])
                code = execute(selected_args, cwd=checkout, env=env)
        except (KeyboardInterrupt, InterruptedError):
            code = 130
        except Exception:
            code = 3
            status["worker_failure"] = True
        finally:
            summaries = list(output.glob("suite-*/summary.json"))
            if len(summaries) == 1:
                summary_file = summaries[0]
                summary = json.loads(summary_file.read_text())
                if summary["status"] == "passed" and code != 0:
                    summary.update(status="infrastructure_failed", finished_at=stamp())
                    private_json(summary_file, summary)
                if summary["status"] != "passed" and code != 130:
                    code = {"failed": 2, "interrupted": 130}.get(summary["status"], 3)
                changed = call(["git", "-C", checkout, "status", "--porcelain"]) or call(["git", "-C", checkout, "rev-parse", "HEAD"]) != revision
                if code == 130 and summary["status"] == "running":
                    summary.update(status="interrupted", finished_at=stamp())
                    private_json(summary_file, summary)
                if changed:
                    summary.update(dirty=True, status="infrastructure_failed")
                    private_json(summary_file, summary)
                    code = 3
                status.update(status=summary["status"], evaluation_status=summary["status"], summary=str(summary_file))
                try:
                    status["upload"] = upload_summary(config, summary_file, call=call, wait_seconds=30 if code == 130 else 300)
                except Exception:
                    status["upload"] = {"status": "pending", "outbox_retained": True}
                    status["status"] = "upload_pending"
                    if code == 0:
                        code = 3
            else:
                status["status"] = "interrupted" if code == 130 else "infrastructure_failed"
            status.update(exit_code=code, finished_at=stamp())
            private_json(state / "status.json", status)
        return code, status


def plist_path():
    return Path.home() / "Library/LaunchAgents" / (LABEL + ".plist")


def log_directory():
    return Path.home() / "Library/Logs"


def launchd_log_paths(config):
    identity = config["checkout_owner"].split(":", 1)[1]
    return tuple(log_directory() / f"{LABEL}-{identity}.{kind}.log" for kind in ("out", "err"))


def prepare_launchd_logs(config):
    directory = log_directory()
    if directory.is_symlink():
        raise ValueError("Native launchd log directory must not be a symlink")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    for filename in launchd_log_paths(config):
        if not filename.exists() and not filename.is_symlink():
            fd = os.open(filename, os.O_CREAT | os.O_EXCL | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
            os.close(fd)
        private_file(filename)


def expected_plist(config, config_path):
    output, error = launchd_log_paths(config)
    return {"Label": LABEL, "ProgramArguments": [config["python"], str(Path(config["checkout"]) / "scripts/daily-evals.py"), "run", "--config", str(config_path)],
            "StartCalendarInterval": {"Hour": 0, "Minute": 0}, "RunAtLoad": False, "Umask": 0o077, "ExitTimeOut": 180,
            "EnvironmentVariables": {"PATH": os.pathsep.join([str(Path(config["hermes"]).parent), str(Path(shutil.which("gh") or "/opt/homebrew/bin/gh").parent), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"])},
            "StandardOutPath": str(output), "StandardErrorPath": str(error)}


def verify_plist(config, config_path, filename):
    private_file(filename)
    if plistlib.loads(Path(filename).read_bytes()) != expected_plist(config, config_path):
        raise ValueError("Foreign scheduler file; no overwrite/removal allowed")


def registered_here(text, target):
    for line in text.splitlines():
        if line.strip().startswith("path = "):
            return line.strip()[7:].strip('"') == str(target)
    return False


def install(args, call=command):
    require_volume()
    if Path(args.state_root).is_symlink():
        raise ValueError("Daily state root must not be a symlink")
    state = Path(args.state_root).resolve()
    filename = state / "config.json"
    target = plist_path()
    if Path(args.checkout).exists() and not filename.exists():
        raise ValueError("Daily checkout destination already exists; preserve its owner")
    if Path(args.auth_home).expanduser().is_symlink():
        raise ValueError("Local authentication directory must not be a symlink")
    if target.exists() and not filename.exists():
        raise ValueError("Existing scheduler has no matching ownership record")
    config = {"owner": OWNER, "repository": REPO, "state_root": str(state), "checkout": str(Path(args.checkout).absolute()),
              "source_repo": str(Path(args.source_repo).resolve()), "auth_home": str(Path(args.auth_home).expanduser().resolve()),
              "python": str(state / "venv/bin/python"), "hermes": str(Path(args.hermes).expanduser().absolute()),
              "checkout_owner": OWNER + ":" + uuid.uuid4().hex, "github_login": args.github_login, "docker_context": args.context, "model": args.model}
    validate_config(config)
    if filename.exists():
        existing = load_config(filename)
        config["checkout_owner"] = existing["checkout_owner"]
        if existing != config:
            raise ValueError("Existing owned configuration differs; preserve it and uninstall before changing paths")
    else:
        if state.exists() and any(state.iterdir()):
            raise ValueError("Nonempty unowned state directory; no overwrite allowed")
        require_volume()
        state.mkdir(mode=0o700, parents=True, exist_ok=True)
        state.chmod(0o700)
        private_json(filename, config)
    load_config(filename)
    with owned_lock(state):
        if target.exists():
            verify_plist(config, filename, target)
        prepare_launchd_logs(config)
        github_identity(config, call)
        revision = prepare_checkout(config, call)
        if not Path(config["python"]).exists():
            call([sys.executable, "-m", "venv", state / "venv"])
        call([config["python"], "-m", "pip", "install", "-r", Path(config["checkout"]) / "requirements-eval.txt"], timeout=300)
        if target.exists():
            verify_plist(config, filename, target)
            try:
                loaded = call(["launchctl", "print", f"gui/{os.getuid()}/{LABEL}"])
            except RuntimeError:
                loaded = ""
            if loaded:
                if not registered_here(loaded, target):
                    raise ValueError("Foreign loaded scheduler; no mutation allowed")
                return {"installed": True, "label": LABEL, "schedule": "00:00 host local time", "commit": revision}
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as handle:
                os.chmod(target, 0o600)
                plistlib.dump(expected_plist(config, filename), handle)
        call(["launchctl", "bootstrap", f"gui/{os.getuid()}", target])
        loaded = call(["launchctl", "print", f"gui/{os.getuid()}/{LABEL}"])
        if not registered_here(loaded, target):
            raise RuntimeError("Scheduler registration could not be confirmed")
        return {"installed": True, "label": LABEL, "schedule": "00:00 host local time", "commit": revision}


def uninstall(config, filename, call=command):
    target = plist_path()
    if not target.exists():
        try:
            call(["launchctl", "print", f"gui/{os.getuid()}/{LABEL}"])
        except RuntimeError:
            return {"installed": False, "preserved": ["authentication", "reports", "checkout", "configuration"]}
        raise ValueError("Loaded scheduler lacks its ownership file; no removal allowed")
    verify_plist(config, filename, target)
    loaded = call(["launchctl", "print", f"gui/{os.getuid()}/{LABEL}"])
    if not registered_here(loaded, target):
        raise ValueError("Foreign loaded scheduler; no mutation allowed")
    call(["launchctl", "bootout", f"gui/{os.getuid()}/{LABEL}"])
    target.unlink()
    return {"installed": False, "preserved": ["authentication", "reports", "checkout", "configuration"]}


def main(argv=None):
    parser = argparse.ArgumentParser(description="Run local daily NED evals and upload only safe result metadata")
    sub = parser.add_subparsers(dest="action", required=True)
    for name in ("run", "status", "uninstall", "retry-upload"):
        command_parser = sub.add_parser(name)
        command_parser.add_argument("--config", type=Path, default=DEFAULT_STATE / "config.json")
        if name == "run":
            command_parser.add_argument("--skill", action="append", default=[])
        if name == "retry-upload":
            command_parser.add_argument("summary", type=Path)
    installer = sub.add_parser("install")
    installer.add_argument("--source-repo", type=Path, required=True)
    installer.add_argument("--state-root", type=Path, default=DEFAULT_STATE)
    installer.add_argument("--checkout", type=Path, default=DEFAULT_CHECKOUT)
    installer.add_argument("--auth-home", type=Path, default=Path.home() / ".hermes")
    installer.add_argument("--hermes", default=shutil.which("hermes") or "")
    installer.add_argument("--github-login", required=True)
    installer.add_argument("--context", default="colima-eval")
    installer.add_argument("--model", default="gpt-6.1-sol")
    args = parser.parse_args(argv)
    def interrupt(_number, _frame):
        raise InterruptedError
    original = {name: signal.signal(name, interrupt) for name in (signal.SIGINT, signal.SIGTERM)}
    try:
        if args.action == "install":
            print(json.dumps(install(args)))
            return 0
        config = load_config(args.config)
        if args.action == "run":
            code, result = run_daily(config, args.skill)
            print(json.dumps(result))
            return code
        if args.action == "status":
            target = plist_path()
            if target.exists():
                verify_plist(config, args.config, target)
            try:
                loaded = registered_here(command(["launchctl", "print", f"gui/{os.getuid()}/{LABEL}"]), target)
            except RuntimeError:
                loaded = False
            status_file = Path(config["state_root"]) / "status.json"
            print(json.dumps({"configured": target.exists(), "loaded": loaded, "label": LABEL, "schedule": "00:00 host local time", "last_run": json.loads(status_file.read_text()) if status_file.exists() else None}))
        elif args.action == "uninstall":
            print(json.dumps(uninstall(config, args.config)))
        else:
            with owned_lock(config["state_root"]):
                print(json.dumps(upload_summary(config, args.summary)))
        return 0
    except (KeyboardInterrupt, InterruptedError):
        print("Daily eval operation interrupted; owned results retained")
        return 130
    except Exception:
        print("Daily eval operation failed; check owned configuration, local auth, volume and retained outbox. No private command output disclosed.")
        return 3
    finally:
        for name, handler in original.items():
            signal.signal(name, handler)


if __name__ == "__main__":
    raise SystemExit(main())
