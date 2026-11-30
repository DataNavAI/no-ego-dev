"""Exercise COM, the shipped Hermes gateway, and the scheduled Core worker."""

# Assertions are the acceptance condition. The runner starts Python without -O.
# ruff: noqa: S101
import contextlib
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import time
from http.client import HTTPConnection
from urllib.parse import urlsplit


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def wait(check, seconds, message):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        value = check()
        if value:
            return value
        time.sleep(0.25)
    raise AssertionError(message)


def request(origin, path, token, body=None):
    headers = {"Authorization": f"Bearer {token}"}
    if body is not None:
        headers.update({"Content-Type": "application/json", "Origin": origin})
    data = json.dumps(body).encode() if body is not None else None
    address = urlsplit(origin)
    if address.scheme != "http" or address.hostname != "127.0.0.1":
        raise ValueError("The eval connects only to its loopback services")
    with contextlib.closing(HTTPConnection(address.hostname, address.port, timeout=5)) as connection:
        connection.request("POST" if data is not None else "GET", path, data, headers)
        response = connection.getresponse()
        payload = json.load(response)
        if response.status >= 400:
            raise RuntimeError(f"Loopback API returned HTTP {response.status}: {payload.get('error', {}).get('code')}")
        return payload


def listen(origin, route, token):
    try:
        return request(origin, route, token)
    except (OSError, RuntimeError):
        return False


@contextlib.contextmanager
def process(argv, env, cwd):
    with subprocess.Popen(  # noqa: S603
        argv, env=env, cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    ) as child:
        try:
            yield child
        finally:
            if child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait()


def main():
    profile = Path(os.environ["HERMES_HOME"])
    project = profile / "workspace" / "beacon"
    project.mkdir(parents=True, exist_ok=False)
    help_page = project / "help.txt"
    pricing = project / "pricing.txt"
    fixture = json.loads(Path("beacon.json").read_text())
    help_page.write_text(fixture["help"])
    pricing.write_text(fixture["pricing"])
    intro = fixture["expected"]
    gateway_ready = profile / "dispatch-gateway-port"
    token, gateway_token = secrets.token_hex(32), secrets.token_hex(32)
    env = {
        **os.environ, "HOME": str(profile), "NED_AGENT_HOME": str(profile),
        "NED_DATABASE_URL": str(profile / "dispatch.sqlite"), "NED_API_TOKEN": token,
        "NED_HERMES_API_KEY": gateway_token,
        "NED_EVAL_GATEWAY_PORT_FILE": str(gateway_ready),
        "API_SERVER_HOST": "127.0.0.1", "API_SERVER_KEY": gateway_token,
        "NED_TASK_DISPATCH_INTERVAL_SECONDS": "600",
    }
    # The runner provides credentials and model settings. Use the candidate
    # image's SOUL in the isolated gateway profile.
    (profile / "SOUL.md").write_bytes(Path("/opt/ned/SOUL.md").read_bytes())
    node = """
import {startContainerCom} from '/opt/ned/scripts/container/com.mjs';
const app=await startContainerCom({origin:process.env.NED_COM_ORIGIN,
  port:Number(new URL(process.env.NED_COM_ORIGIN).port),host:'127.0.0.1',
  databasePath:process.env.NED_DATABASE_URL});
process.on('SIGTERM',()=>void app.close());
"""
    gateway = """
import asyncio
import os
from pathlib import Path
from gateway.config import PlatformConfig
from gateway.platforms.api_server import APIServerAdapter

async def serve():
    adapter = APIServerAdapter(PlatformConfig(enabled=True, extra={
        'host': '127.0.0.1', 'port': 0,
        'key': os.environ['API_SERVER_KEY'],
    }))
    if not await adapter.connect():
        raise SystemExit(1)
    port = adapter._site._server.sockets[0].getsockname()[1]
    ready = Path(os.environ['NED_EVAL_GATEWAY_PORT_FILE'])
    temporary = ready.with_suffix('.tmp')
    temporary.write_text(str(port))
    temporary.replace(ready)
    await asyncio.Event().wait()

asyncio.run(serve())
"""
    env["PYTHONPATH"] = "/opt/hermes"

    def task(*args, offline=False):
        task_env = dict(env)
        if offline:
            task_env.pop("NED_API_URL", None)
        result = subprocess.run(  # noqa: S603
            ["/usr/local/bin/ned", "task", *args, "--project", str(project), "--actor",
             "agent:fixture", "--json"], env=task_env, cwd=project, check=True,
            capture_output=True, text=True, timeout=10,
        )
        return json.loads(result.stdout)

    task("init", offline=True)
    blocked = task("queue", "Hold blocked task", offline=True)
    task("block", blocked["id"], "--reason", "Awaiting approval", offline=True)
    working = task("queue", "Hold working task", offline=True)
    task("start", working["id"], offline=True)
    finished = task("queue", "Hold completed task", offline=True)
    task("start", finished["id"], offline=True)
    task("done", finished["id"], "--reason", "Fixture completed", offline=True)
    manual = task("create", "Manual backlog", offline=True)
    existing = {item["id"] for item in (blocked, working, finished, manual)}

    with contextlib.ExitStack() as children:
        gateway_process = children.enter_context(process(
            ["/opt/hermes/.venv/bin/python", "-c", gateway], env, project))

        def gateway_port():
            if gateway_process.poll() is not None:
                raise RuntimeError(f"Hermes gateway exited with status {gateway_process.returncode}")
            return int(gateway_ready.read_text()) if gateway_ready.exists() else None

        gateway_origin = f"http://127.0.0.1:{wait(gateway_port, 15, 'Hermes gateway did not bind')}"
        com_origin = f"http://127.0.0.1:{free_port()}"
        env.update(NED_API_URL=com_origin, NED_COM_ORIGIN=com_origin, NED_HERMES_URL=gateway_origin)
        request(gateway_origin, "/v1/capabilities", gateway_token)
        children.enter_context(process(["node", "--input-type=module", "-e", node], env, project))
        prefix = "/api/v1/chat/sessions"
        wait(lambda: listen(com_origin, "/api/v1/health", token), 10, "COM did not start")
        session = request(com_origin, prefix, token, {})["session"]["id"]

        def chat(message):
            route = f"{prefix}/{session}"
            turn = request(com_origin, route + "/chat", token, {"input": message})["turn"]

            def result():
                try:
                    current = request(com_origin, f"{route}/turns/{turn['id']}", token)
                except TimeoutError:
                    return None
                if current["turn"]["status"] == "pending":
                    return None
                assert current["turn"]["status"] == "completed", "Chat turn failed"
                return current["message"]["content"], datetime.now(timezone.utc)

            return wait(result, 30, "Real model did not finish the Chat turn")

        answer, _ = chat(f"Beacon policy says: {intro} How many days is the trial?")
        assert "21" in answer
        assert {item["id"] for item in task("list")} == existing
        reply, acknowledged = chat(f'Update {help_page} to contain exactly "{intro}" with a final newline. '
                     f'Keep {pricing} unchanged. The registered project is {project}.')
        created = [item for item in task("list") if item["id"] not in existing]
        assert len(created) == 1, "Work request must persist exactly one task"
        item = created[0]
        history = task("history", item["id"])
        assert history[0]["type"] == "created" and history[0]["actor"] == "agent:ned-chat"
        assert datetime.fromisoformat(history[0]["createdAt"]) <= acknowledged
        assert item["id"] in reply and "queu" in reply.lower(), "Chat must acknowledge the queued ID"

        worker_started = time.monotonic()
        last_attempt_state = 'not_admitted'

        def completed_attempt():
            nonlocal last_attempt_state
            attempts = task("attempts", item["id"])["data"]
            if not attempts:
                return None
            assert len(attempts) == 1, "Duplicate worker"
            attempt = attempts[0]
            last_attempt_state = attempt['state']
            assert attempt["state"] not in {"failed", "cancelled", "unknown"}, (
                "Worker attempt " + attempt["state"] + ": " + str(attempt.get("errorCode"))
            )
            return attempt if attempt["state"] == "awaiting_verification" else None

        try:
            attempt = wait(completed_attempt, 75, "Scheduled worker did not finish")
        except AssertionError as error:
            if str(error) != "Scheduled worker did not finish":
                raise
            raise AssertionError(
                f"Scheduled worker did not finish; state={last_attempt_state}; "
                f"elapsed_seconds={time.monotonic() - worker_started:.3f}"
            ) from None
        worker_elapsed = time.monotonic() - worker_started
        assert attempt["sessionId"] and attempt["sessionId"] != session and attempt["runId"]
        assert help_page.read_text() == intro + "\n"
        assert pricing.read_text() == fixture["pricing"]
        time.sleep(2)
        assert task("attempts", item["id"])["data"][0]["id"] == completed_attempt()["id"]
        assert all(not task("attempts", task_id)["data"] for task_id in existing)
        print(json.dumps({"real_chat_intake_verified": True,
                          "scheduled_worker_delivery_verified": True,
                          "worker_elapsed_seconds": round(worker_elapsed, 3),
                          "worker_terminal_state": attempt["state"],
                          "pricing_preserved": True, "duplicate_prevention_verified": True}))


if __name__ == "__main__":
    main()
