"""On-demand real Docker acceptance for TC-003/004; no host profiles or keys."""
import argparse
import datetime
import http.cookiejar
import json
from pathlib import Path
import platform
import secrets
import shutil
import signal
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import base64

ROOT = Path(__file__).resolve().parents[4]
TOOL_CASES = {"github-cli/auth-config", "shell/coreutils", "git/ripgrep", "archive/crypto/ssh", "gcc/g++/make",
              "python/sqlite/yaml", "node/npm/npx/native-sqlite", "ffmpeg/ffprobe",
              "ned/hermes/browser-harness/aws", "curl/chrome-javascript/screenshot"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--context", help="Docker context (default: current Docker context)")
    parser.add_argument("--image", help="Reuse an existing image; otherwise build a test image")
    parser.add_argument("--expected-architecture", choices=("amd64", "arm64"), help="Require native host/daemon/image/binary execution for this architecture")
    args = parser.parse_args()
    executable = shutil.which("docker")
    if not executable:
        raise RuntimeError("Docker is required; no acceptance cases were run")
    cli = [executable] + (["--context", args.context] if args.context else [])
    identity = "ned-image-test-" + secrets.token_hex(8)
    name = identity
    image = args.image or identity + ":test"
    volumes = [identity + "-" + part for part in ("profile", "db", "projects", "unrelated")]
    containers = [name, name + "-noauth", name + "-unrelated", name + "-seed", name + "-tools", name + "-broken-tools"]
    stage = "Docker prerequisite"
    clean = []
    built = False
    identity_images = []
    resource_names = {"containers": containers, "volumes": volumes}
    print(json.dumps({"test_resources": resource_names}), flush=True)

    def command(*arguments, timeout=180, check=True, input=None):
        result = subprocess.run(  # noqa: S603 - fixed Docker executable, argv, no shell
            cli + list(arguments), capture_output=True, text=True,
            timeout=timeout, check=False, cwd=ROOT, input=input,
        )
        if check and result.returncode != 0:
            # Docker stderr can contain operator config. Never print arbitrary output.
            raise RuntimeError(f"{stage}: Docker command failed (exit {result.returncode})")
        return result

    def docker(*arguments, **kwargs):
        return command(*arguments, **kwargs).stdout.strip()

    def interrupted(signum, _frame):
        raise InterruptedError(f"Acceptance interrupted by signal {signum}")

    original_signals = {signum: signal.getsignal(signum) for signum in (signal.SIGINT, signal.SIGTERM)}
    for signum in original_signals:
        signal.signal(signum, interrupted)

    try:
        aliases = {"x86_64": "amd64", "amd64": "amd64", "AMD64": "amd64", "aarch64": "arm64", "arm64": "arm64"}
        host_architecture = aliases.get(platform.machine(), platform.machine())
        daemon_raw = docker("info", "--format", "{{.Architecture}}")
        daemon_architecture = aliases.get(daemon_raw, daemon_raw)
        if args.expected_architecture and (host_architecture != args.expected_architecture or daemon_architecture != args.expected_architecture):
            raise RuntimeError("Host and Docker daemon must match the requested native architecture")
        assert docker("info", "--format", "{{.OSType}}") == "linux"  # noqa: S101
        git_executable = shutil.which("git")
        if not git_executable:
            raise RuntimeError("Git is required to verify the image source revision")
        revision = subprocess.run(  # noqa: S603 - resolved Git executable, fixed argv, no shell
            [git_executable, "rev-parse", "HEAD"], cwd=ROOT, capture_output=True,
            text=True, check=True, timeout=10,
        ).stdout.strip()
        if not args.image:
            stage = "Image build"
            # No auth input exists during build; context uses the committed allowlist.
            docker("build", "--build-arg", "NED_BUILD_REVISION=" + revision, "-t", image, ".", timeout=1800)
            built = True
        image_id = docker("image", "inspect", image, "--format", "{{.Id}}")
        image_architecture = docker("image", "inspect", image, "--format", "{{.Architecture}}")
        if args.expected_architecture:
            assert image_architecture == args.expected_architecture  # noqa: S101
        stage = "TC-009 offline installed tools"
        tool_run = command("run", "--name", containers[4], "--network", "none", "--read-only",
                             "--tmpfs", "/tmp:rw,exec,mode=1777", "--user", "hermes", "--workdir", "/tmp",  # noqa: S108 -- private disposable container tmpfs, no host mount
                             "--entrypoint", "/opt/ned/python/bin/python", image,
                             "/opt/ned/scripts/container/test-tools.py", timeout=300, check=False)
        tool_receipt = json.loads(tool_run.stdout.splitlines()[-1])
        if tool_run.returncode:
            # Only a known case name reaches diagnostics; never relay raw output.
            if tool_receipt.get("case") in TOOL_CASES:
                stage += ": " + tool_receipt["case"]
            raise RuntimeError("Installed tool suite failed")
        assert tool_receipt["result"] == "pass" and set(tool_receipt["cases"]) == TOOL_CASES and len(tool_receipt["cases"]) == len(TOOL_CASES)  # noqa: S101
        broken_browser = (ROOT / "docs/features/standalone-container/tests/fixtures/broken-chrome.sh").read_text()
        for variant in ("missing", "version-only"):
            rejected = command("run", "-i", "--name", containers[5], "--network", "none", "--read-only",
                               "--tmpfs", "/tmp:rw,exec,mode=1777", "--user", "hermes", "--workdir", "/tmp",  # noqa: S108 -- container-private tmpfs
                               "-e", "NED_BROWSER_FIXTURE=" + variant, "--entrypoint", "bash", image, "-c",
                               'mkdir -p /tmp/ned-fake-bin; cat > /tmp/ned-fake-bin/google-chrome; '
                               'chmod 700 /tmp/ned-fake-bin/google-chrome; export PATH="/tmp/ned-fake-bin:$PATH"; '
                               'exec /opt/ned/python/bin/python /opt/ned/scripts/container/test-tools.py',
                               input=broken_browser, timeout=300, check=False)
            failure = json.loads(rejected.stdout.splitlines()[-1])
            assert rejected.returncode == 1 and failure["case"] == "curl/chrome-javascript/screenshot" and failure["result"] == "fail"  # noqa: S101
            expected_error = "google-chrome failed" if variant == "missing" else "Chrome JavaScript DOM rendering"
            assert expected_error in failure["error"]  # noqa: S101
            docker("rm", "-v", containers[5])
        tool_receipt["negative_browser_variants"] = ["missing", "version-only"]
        stage = "TC-009 embedded source identity rejection"
        # Derive a disposable image with bad embedded metadata and a correct OCI
        # revision label. Never rewrite the tested image or a live container.
        base_alias, invalid_image = identity + ":identity-base", identity + ":identity-null"
        existing_images = docker("image", "ls", "--format", "{{.Repository}}:{{.Tag}}").splitlines()
        assert base_alias not in existing_images and invalid_image not in existing_images  # noqa: S101
        identity_images.extend([invalid_image, base_alias])
        docker("image", "tag", image_id, base_alias)
        with tempfile.TemporaryDirectory(prefix=identity + "-identity-") as fixture:
            directory = Path(fixture)
            (directory / "Dockerfile").write_text("FROM " + base_alias + "\nCOPY build-info.json /opt/ned/build-info.json\n")
            (directory / "build-info.json").write_text(json.dumps({"revision": None, "builtAt": "20261130123456"}))
            docker("build", "--label", "org.opencontainers.image.revision=" + revision, "--tag", invalid_image, str(directory), timeout=300)
        assert docker("image", "inspect", invalid_image, "--format", '{{index .Config.Labels "org.opencontainers.image.revision"}}') == revision  # noqa: S101
        rejected = command("run", "--name", containers[5], "--network", "none", "--read-only",
                           "--tmpfs", "/tmp:rw,exec,mode=1777", "--user", "hermes", "--workdir", "/tmp",  # noqa: S108 -- isolated executable test tmpfs
                           "--entrypoint", "/opt/ned/python/bin/python", invalid_image,
                           "/opt/ned/scripts/container/test-tools.py", timeout=300, check=False)
        failure = json.loads(rejected.stdout.splitlines()[-1])
        assert rejected.returncode == 1 and failure["case"] == "ned/hermes/browser-harness/aws" and failure["error"] == "known full source revision"  # noqa: S101
        docker("rm", "-v", containers[5])
        tool_receipt["negative_identity_variant"] = "null embedded revision despite correct OCI revision"
        print(json.dumps({"case": "TC-009", "tools": tool_receipt}), flush=True)
        with tempfile.TemporaryDirectory(prefix=identity + "-") as temp:
            envfile = Path(temp) / "runtime.env"
            password = secrets.token_urlsafe(32)
            api_token = secrets.token_hex(32)
            envfile.touch(mode=0o600)
            envfile.write_text("HERMES_DASHBOARD_BASIC_AUTH_USERNAME=acceptance\n"
                               "HERMES_DASHBOARD_BASIC_AUTH_PASSWORD=" + password + "\n"
                               "NED_API_TOKEN=" + api_token + "\n")
            com_origin = "http://127.0.0.1:8787"

            def launch():
                docker("run", "-d", "--name", name, "--env-file", str(envfile),
                       "-e", "NED_COM_ORIGIN=" + com_origin,
                       "-p", "127.0.0.1::9119", "-p", "127.0.0.1::8787",
                       "-v", volumes[0] + ":/opt/data", "-v", volumes[1] + ":/var/lib/ned",
                       "-v", volumes[2] + ":/projects", image)

            def healthy():
                deadline = time.monotonic() + 180
                while time.monotonic() < deadline:
                    # Docker's cached health status may precede the current restart.
                    current = command("exec", name, "node", "/opt/ned/scripts/container/health.mjs", check=False)
                    state = json.loads(docker("inspect", name))[0]["State"]
                    if not state["Running"]:
                        raise RuntimeError("Container exited before readiness")
                    if current.returncode == 0 and state["Health"]["Status"] == "healthy":
                        return
                    time.sleep(0.25)
                raise RuntimeError("Live service readiness exceeded 180 seconds")

            def http_checks():
                dashboard = "http://" + docker("port", name, "9119/tcp")
                com = "http://" + docker("port", name, "8787/tcp")
                client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

                def get(url, headers=None):
                    try:
                        with client.open(urllib.request.Request(url, headers=headers or {}), timeout=5) as response:  # noqa: S310 - URLs originate from loopback-only Docker port mappings
                            return response.status, response.read()
                    except urllib.error.HTTPError as error:
                        return error.code, error.read()

                def com_get(path, headers=None):
                    # Random Docker host ports avoid collisions; requests must use
                    # the configured external authority, including on recreation.
                    authorization = "Basic " + base64.b64encode(("acceptance:" + password).encode()).decode()
                    return get(com + path, {"Host": urllib.parse.urlsplit(com_origin).netloc, "Authorization": authorization, **(headers or {})})

                assert get(dashboard + "/")[0] == 200  # noqa: S101 - executable test assertions
                health = json.loads(get(dashboard + "/api/health")[1])
                assert health["ok"] is True and health["auth_required"] is True  # noqa: S101
                assert get(dashboard + "/api/config")[0] == 401  # noqa: S101
                payload = json.dumps({"provider": "basic", "username": "acceptance", "password": password}).encode()
                request = urllib.request.Request(dashboard + "/auth/password-login", data=payload,  # noqa: S310 - loopback-only Docker dashboard URL
                                                 headers={"Content-Type": "application/json", "Origin": dashboard})  # noqa: S310 - loopback-only Docker dashboard URL
                with client.open(request, timeout=5) as response:
                    assert response.status == 200 and json.load(response)["ok"]  # noqa: S101
                with client.open(dashboard + "/?profile=default&qa=landing", timeout=5) as response:  # noqa: S310 - loopback-only dashboard
                    landing = urllib.parse.urlsplit(response.url)
                    assert response.status == 200 and landing.path == "/sessions"  # noqa: S101
                    assert urllib.parse.parse_qs(landing.query) == {"profile": ["default"], "qa": ["landing"]}  # noqa: S101
                assert get(dashboard + "/sessions?profile=default")[0] == 200  # noqa: S101
                assert get(dashboard + "/api/config")[0] == 200  # noqa: S101
                assert get(com + "/api/health", {"Host": urllib.parse.urlsplit(com_origin).netloc})[0] == 401  # noqa: S101
                assert com_get("/")[0] == 200  # noqa: S101
                status, body = get(com + "/api/v1/auth/context", {"Host": urllib.parse.urlsplit(com_origin).netloc, "Authorization": "Bearer " + api_token})
                assert status == 200 and len(json.loads(body)["instanceId"]) == 64  # noqa: S101
                status, body = com_get("/api/health")
                assert status == 200 and json.loads(body) == {"status": "ok", "service": "nedcom"}  # noqa: S101
                for headers in ({"Host": "evil.example"}, {"Origin": "https://evil.example"}):
                    assert com_get("/api/health", headers)[0] == 403  # noqa: S101
                status, body = com_get("/api/projects")
                assert status == 200  # noqa: S101
                return json.loads(body)

            stage = "TC-003 fresh startup and authenticated HTTP"
            launch()
            healthy()
            node_architecture = docker("exec", name, "node", "-p", "process.arch")
            node_architecture = {"x64": "amd64", "arm64": "arm64"}.get(node_architecture, node_architecture)
            if args.expected_architecture:
                assert node_architecture == args.expected_architecture  # noqa: S101
            assert http_checks() == {"projects": []}  # noqa: S101
            metadata = json.loads(docker("exec", name, "cat", "/opt/ned/build-info.json"))
            assert metadata["revision"] == revision  # noqa: S101
            assert len(metadata["builtAt"]) == 14 and metadata["builtAt"].isdigit()  # noqa: S101
            expected_version = json.loads((ROOT / "package.json").read_text())["version"] + "+" + metadata["builtAt"] + "." + revision[:7]
            assert type(metadata.get("dirty", False)) is bool  # noqa: S101
            if metadata.get("dirty") is True:
                expected_version += ".dirty"
            assert docker("exec", "--user", "hermes", name, "ned", "--version") == expected_version  # noqa: S101
            docker("exec", "--user", "hermes", name, "/opt/ned/python/bin/python", "-c",
                   'import yaml,pathlib;h=pathlib.Path("/opt/data");m=yaml.safe_load((h/"distribution.yaml").read_text());'
                   'assert all((h/p).exists() for p in m["distribution_owned"]);'
                   'assert yaml.safe_load((h/"config.yaml").read_text())["terminal"]["cwd"]=="/projects"')
            docker("exec", "--user", "hermes", name, "sh", "-c",
                   'mkdir -p /projects/acceptance; printf synthetic > /projects/acceptance/sentinel;'
                   'printf synthetic > /opt/data/operator-sentinel; printf "\\n# retained\\n" >> /opt/data/config.yaml;'
                   'ned task init --project /projects/acceptance --json')
            task = json.loads(docker("exec", "--user", "hermes", name, "ned", "task", "create",
                                    "Container image acceptance", "--project", "/projects/acceptance", "--json"))
            stage = "TC-004 supervised recovery"
            for service in ("dashboard", "ned-com"):
                service_path = "/run/service/" + service
                before = docker("exec", name, "/command/s6-svstat", "-o", "pid", service_path)
                docker("exec", name, "/opt/ned/python/bin/python", "-c",
                       'import pathlib,pwd,sys;rows=pathlib.Path("/proc/"+sys.argv[1]+"/status").read_text().splitlines();'
                       'uids=next(row.split()[1:] for row in rows if row.startswith("Uid:"));'
                       'assert all(int(uid)==pwd.getpwnam("hermes").pw_uid for uid in uids)', before)
                docker("exec", name, "/command/s6-svc", "-k", service_path)
                deadline = time.monotonic() + 60
                while time.monotonic() < deadline:
                    after = docker("exec", name, "/command/s6-svstat", "-o", "pid", service_path)
                    if after.isdigit() and after != "0" and after != before:
                        break
                    time.sleep(0.25)
                else:
                    raise RuntimeError(f"{service}: no replacement process within 60 seconds")
                healthy()
                http_checks()
            stage = "TC-004 graceful shutdown and retained volumes"
            started = time.monotonic()
            docker("stop", "--timeout", "30", name)
            stop_seconds = time.monotonic() - started
            exit_code = int(docker("inspect", name, "--format", "{{.State.ExitCode}}"))
            print(json.dumps({"case": "TC-004", "shutdown": {"seconds": round(stop_seconds, 2), "exit_code": exit_code}}), flush=True)
            assert stop_seconds < 30 and exit_code == 0  # noqa: S101
            docker("rm", "-v", name)
            com_origin = "http://127.0.0.1:8790"
            stage = "TC-004 retained project and authenticated HTTP"
            launch()
            healthy()
            assert http_checks()["projects"][0]["displayPath"] == "/projects/acceptance"  # noqa: S101
            stage = "TC-004 retained task identity"
            retained = json.loads(docker("exec", "--user", "hermes", name, "ned", "task", "list", "--project", "/projects/acceptance", "--json"))
            assert retained[0]["id"] == task["id"]  # noqa: S101
            for location in ("/projects/acceptance/sentinel", "/opt/data/operator-sentinel"):
                stage = "TC-004 retained " + ("project sentinel" if location.startswith("/projects/") else "profile sentinel")
                assert docker("exec", "--user", "hermes", name, "cat", location) == "synthetic"  # noqa: S101
            stage = "TC-004 retained profile configuration"
            assert "# retained" in docker("exec", "--user", "hermes", name, "tail", "-2", "/opt/data/config.yaml")  # noqa: S101
            stage = "TC-003 missing authentication"
            noauth = command("run", "--name", containers[1], image, check=False, timeout=60)
            assert noauth.returncode != 0 and docker("inspect", containers[1], "--format", "{{.State.ExitCode}}") != "0"  # noqa: S101
            stage = "TC-004 unrelated profile refusal"
            docker("run", "--name", containers[3], "--entrypoint", "sh", "-v", volumes[3] + ":/check", image,
                   "-c", "printf unchanged > /check/sentinel")
            seed_mounts = json.loads(docker("inspect", containers[3], "--format", "{{json .Mounts}}"))
            seed_anonymous = [mount["Name"] for mount in seed_mounts if mount["Type"] == "volume" and mount["Name"] not in volumes]
            volumes.extend(seed_anonymous)  # Retain exact ownership even if an early removal regresses.
            unrelated = command("run", "--name", containers[2], "--env-file", str(envfile),
                                "-v", volumes[3] + ":/opt/data", image, check=False, timeout=60)
            assert unrelated.returncode != 0  # noqa: S101
            docker("rm", "-v", containers[3])
            remaining_volumes = set(docker("volume", "ls", "--format", "{{.Name}}").splitlines())
            assert seed_anonymous and not remaining_volumes.intersection(seed_anonymous)  # noqa: S101
            content = docker("run", "--name", containers[3], "--entrypoint", "sh", "-v", volumes[3] + ":/check", image,
                             "-c", "test ! -e /check/SOUL.md && cat /check/sentinel")
            assert content == "unchanged"  # noqa: S101
            receipt = {"result": "pass", "cases": ["TC-003", "TC-004", "TC-009"], "tools": tool_receipt, "image_id": image_id,
                       "tested_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                       "stop_seconds": round(stop_seconds, 2), "platform": daemon_raw,
                       "host_architecture": host_architecture, "docker_architecture": daemon_architecture,
                       "image_architecture": image_architecture, "node_architecture": node_architecture,
                       "expected_architecture": args.expected_architecture,
                       "native_execution": host_architecture == daemon_architecture == image_architecture == node_architecture,
                       "anonymous_volume_cleanup_checked": True,
                       "com_origins": ["http://127.0.0.1:8787", com_origin],
                       "dashboard_root": "authenticated /sessions redirect with query retained",
                       "observations": "Actual authenticated dashboard and COM HTTP/perimeter, complete profile/CLI, service replacement, clean shutdown, retained state and negative startup passed; no model calls."}
    except Exception as error:
        # Report only this harness's line number, never exception text, source
        # lines, locals or arbitrary Docker output (which may contain auth).
        trace = error.__traceback__
        line = None
        while trace:
            if trace.tb_frame.f_code.co_filename == __file__:
                line = trace.tb_lineno
            trace = trace.tb_next
        raise RuntimeError(f"{stage}: acceptance failed ({type(error).__name__}, harness line {line}); no pass recorded") from None
    finally:
        # Ignore further signals only while bounded, resource-scoped cleanup executes.
        for signum in original_signals:
            signal.signal(signum, signal.SIG_IGN)
        for container in containers:
            command("rm", "-f", "-v", container, timeout=30, check=False)
        for volume in volumes:
            command("volume", "rm", volume, timeout=30, check=False)
        for fixture_image in identity_images:
            command("image", "rm", fixture_image, timeout=30, check=False)
        # Failed inspect is not proof of absence when Docker itself is unavailable.
        # Require a successful inventory before reporting cleanup as complete.
        for arguments, owned in ((["container", "ls", "-a", "--format", "{{.Names}}"], containers),
                                 (["volume", "ls", "--format", "{{.Name}}"], volumes)):
            inventory = command(*arguments, timeout=30, check=False)
            if inventory.returncode != 0:
                clean.append("Docker inventory unavailable")
            else:
                clean.extend(sorted(set(inventory.stdout.splitlines()) & set(owned)))
        if identity_images:
            inventory = command("image", "ls", "--format", "{{.Repository}}:{{.Tag}}", timeout=30, check=False)
            if inventory.returncode != 0:
                clean.append("Docker image inventory unavailable")
            else:
                clean.extend(sorted(set(inventory.stdout.splitlines()) & set(identity_images)))
        if built:
            command("image", "rm", image, timeout=30, check=False)
        for signum, original in original_signals.items():
            signal.signal(signum, original)
        if clean:
            raise RuntimeError("Cleanup incomplete for owned resources: " + ", ".join(clean))
    receipt["cleanup"] = "owned containers, volumes and synthetic runtime credentials removed"
    print(json.dumps(receipt), flush=True)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, InterruptedError) as failure:
        raise SystemExit(str(failure)) from None
