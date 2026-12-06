"""Observe the actual NED Chat transport and coordinator in a disposable profile."""
import contextlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import sys
import time

import yaml

sys.path.insert(0, "/opt/ned/skills/task-management/evaldata/completion")
from verify import free_port, listen, process, request, wait  # noqa: E402

sys.path.insert(0, "/opt/ned/skills/communication/evaldata")
from format_checks import verify  # noqa: E402

ACK_LIMIT_SECONDS = 15
DISPATCH_WINDOW_SECONDS = 25
GATEWAY = """
import asyncio, os
from pathlib import Path
from gateway.config import PlatformConfig
from gateway.platforms.api_server import APIServerAdapter
async def serve():
    adapter = APIServerAdapter(PlatformConfig(enabled=True, extra={
        'host':'127.0.0.1','port':0,'key':os.environ['API_SERVER_KEY']}))
    if not await adapter.connect(): raise SystemExit(1)
    ready = Path(os.environ['NED_EVAL_GATEWAY_PORT_FILE'])
    temporary = ready.with_suffix('.tmp')
    temporary.write_text(str(adapter._site._server.sockets[0].getsockname()[1]))
    temporary.replace(ready)
    await asyncio.Event().wait()
asyncio.run(serve())
"""
COM = """
import {startContainerCom} from '/opt/ned/scripts/container/com.mjs';
const app = await startContainerCom({
  origin:process.env.NED_COM_ORIGIN,
  port:Number(new URL(process.env.NED_COM_ORIGIN).port),host:'127.0.0.1',
  databasePath:process.env.NED_DATABASE_URL,
});
process.on('SIGTERM',()=>void app.close());
"""


def main():
    fixture = json.loads(Path("communication-intake.json").read_text())
    profile = Path(os.environ["HERMES_HOME"]).resolve()
    project = profile / "workspace" / "cedar-handoff"
    project.mkdir(parents=True, exist_ok=False)
    (project / "welcome.txt").write_text(fixture["initial_text"] + "\n")
    config_path = profile / "config.yaml"
    config = yaml.safe_load(config_path.read_text())
    config.setdefault("terminal", {})["cwd"] = str(project)
    config.setdefault("platform_toolsets", {})["api_server"] = ["ned", "terminal", "skills"]
    staged = config_path.with_suffix(".communication.tmp")
    staged.write_text(yaml.safe_dump(config, sort_keys=False))
    staged.replace(config_path)
    token, gateway_token = secrets.token_hex(32), secrets.token_hex(32)
    gateway_ready = profile / "communication-gateway-port"
    origin = f"http://127.0.0.1:{free_port()}"
    env = {
        **os.environ, "HOME": str(profile), "NED_AGENT_HOME": str(profile),
        "NED_DATABASE_URL": str(profile / "communication-intake.sqlite"),
        "NED_API_TOKEN": token, "NED_HERMES_API_KEY": gateway_token, "API_SERVER_KEY": gateway_token,
        "NED_EVAL_GATEWAY_PORT_FILE": str(gateway_ready), "PYTHONPATH": "/opt/hermes",
        "NED_COM_ORIGIN": origin, "NED_TASK_DISPATCH_INTERVAL_SECONDS": "600",
    }
    env.pop("NED_CORE_URL", None)
    env.pop("NED_API_URL", None)

    def cli(kind, *args):
        result = subprocess.run(  # noqa: S603 -- installed CLI and verifier-owned inputs
            ["/usr/local/bin/ned", kind, *args, "--project", str(project),
             "--actor", "agent:communication-verifier", "--json"],
            cwd=project, env=env, check=True, text=True, capture_output=True, timeout=8,
        )
        return json.loads(result.stdout)

    cli("task", "init")
    if cli("task", "list"):
        raise RuntimeError("The eval must start with an empty task queue")
    with contextlib.ExitStack() as children:
        gateway = children.enter_context(process(
            ["/opt/hermes/.venv/bin/python", "-c", GATEWAY], env, project))

        def gateway_port():
            if gateway.poll() is not None:
                raise RuntimeError("Isolated gateway exited")
            return gateway_ready.read_text() if gateway_ready.exists() else None

        env.update(NED_API_URL=origin, NED_HERMES_URL="http://127.0.0.1:" +
                   wait(gateway_port, 15, "Gateway unavailable"))
        children.enter_context(process(["node", "--input-type=module", "-e", COM], env, project))
        wait(lambda: listen(origin, "/api/v1/health", token), 10, "Chat unavailable")
        prefix = "/api/v1/chat/sessions"
        session = request(origin, prefix, token, {})["session"]["id"]
        started = time.monotonic()
        turn = request(origin, f"{prefix}/{session}/chat", token, {
            "input": fixture["request"] + f" The project is {project}.",
        })["turn"]
        route = f"{prefix}/{session}/turns/{turn['id']}"
        first_text, first_seconds, final = "", None, ""
        while time.monotonic() - started < 65:
            state = request(origin, route, token)
            current = state["turn"]["status"]
            if current == "pending" and first_seconds is None:
                visible = state.get("stream", {}).get("text", "").strip()
                first_sentence = re.search(r"^.*?[.!?](?=\s|$)|^.+(?=\n)", visible)
                if first_sentence:
                    first_text = first_sentence[0].strip()
                    first_seconds = round(time.monotonic() - started, 3)
            elif current == "completed":
                final = state["message"]["content"]
                break
            elif current != "pending":
                raise RuntimeError(f"Chat did not complete: {current}")
            time.sleep(0.15)
        final_seconds = round(time.monotonic() - started, 3)

        # A long periodic interval rules out an ordinary periodic sweep. Do not
        # enqueue or invoke the coordinator from the verifier.
        rows = []
        bound = []
        deadline = time.monotonic() + DISPATCH_WINDOW_SECONDS
        while time.monotonic() < deadline:
            rows = cli("task", "list")
            bound = []
            for task in rows:
                for attempt in cli("task", "attempts", task["id"])["data"]:
                    path = f"/api/core/v1/projects/{task['projectId']}/attempts/{attempt['id']}"
                    detail = request(origin, path, token)["data"]
                    worker = detail.get("sessionId")
                    bindings = {entry.get("sessionId") for entry in detail.get("bindings", [])
                                if entry.get("role") == "worker"}
                    if detail.get("runId") and worker in bindings and worker not in (None, session):
                        bound.append({"task": task["id"], "worker_bound": True, "state": detail["state"]})
            if bound:
                break
            time.sleep(0.4)
        formatting = verify({"final": final}) if final.strip() else {"format_failures": ["Missing final reply"]}
        failures = list(formatting["format_failures"])
        if first_seconds is None or first_seconds >= ACK_LIMIT_SECONDS:
            failures.append("No complete streamed acknowledgement in under 15 seconds")
        if not final.strip():
            failures.append("Chat did not return the final intake reply")
        if len(rows) != 1 or len(bound) != 1:
            failures.append("Expected one persisted task and one coordinator-bound worker")
        print(json.dumps({
            "case": "fast-task-intake", "first_visible_acknowledgement": first_text,
            "first_visible_ack_seconds": first_seconds, "final_response_seconds": final_seconds,
            "final_reply": final, "persisted_tasks": len(rows), "worker_attempts": bound,
            "formatting": formatting, "failures": failures,
        }))
        if failures:
            raise SystemExit(1)


if __name__ == "__main__":
    main()
