"""Send a real Chat request and independently wait for task-worker completion."""
import contextlib
import json
import os
from pathlib import Path
import secrets
import hashlib

import yaml
import socket
import stat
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
    manifest = json.loads(Path("completion-request.json").read_text())
    profile = Path(os.environ["HERMES_HOME"]).resolve()
    project = profile / "workspace" / "welcome-bundle"
    project.mkdir(parents=True, exist_ok=False)
    for name, text in manifest["inputs"].items():
        (project / name).write_text(text)
    config_file = profile / "config.yaml"
    config = yaml.safe_load(config_file.read_text())
    config.setdefault("terminal", {})["cwd"] = str(project)
    config.setdefault("agent", {})["max_turns"] = 40
    config["agent"].setdefault("reasoning_effort", "medium")
    config_file.write_text(yaml.safe_dump(config, sort_keys=False))
    (profile / "SOUL.md").write_bytes(Path("/opt/ned/SOUL.md").read_bytes())
    gateway_ready = profile / "completion-gateway-port"
    token, gateway_token = secrets.token_hex(32), secrets.token_hex(32)
    env = {**os.environ, "HOME": str(profile), "NED_AGENT_HOME": str(profile),
           "NED_DATABASE_URL": str(profile / "completion.sqlite"), "NED_API_TOKEN": token,
           "NED_HERMES_API_KEY": gateway_token, "API_SERVER_KEY": gateway_token,
           "NED_EVAL_GATEWAY_PORT_FILE": str(gateway_ready), "PYTHONPATH": "/opt/hermes",
           "NED_TASK_DISPATCH_INTERVAL_SECONDS": "1"}
    env.pop("NED_CORE_URL", None)
    env.pop("NED_API_URL", None)

    def cli(kind, *args):
        value = subprocess.run(  # noqa: S603 -- installed CLI, fixed synthetic project and read operations
            ["/usr/local/bin/ned", kind, *args, "--project", str(project),
             "--actor", "agent:completion-verifier", "--json"],
            env=env, cwd=project, capture_output=True, text=True, timeout=10, check=True,
        )
        return json.loads(value.stdout)

    # The only tracking mutation the fixture performs is project initialization.
    project_id = cli("task", "init")["projectId"]
    if cli("goal", "list") or cli("task", "list"):
        raise AssertionError("Completion acceptance must start without seeded work")
    gateway = """
import asyncio, os
from pathlib import Path
from gateway.config import PlatformConfig
from gateway.platforms.api_server import APIServerAdapter
async def serve():
    adapter = APIServerAdapter(PlatformConfig(enabled=True, extra={
        'host':'127.0.0.1','port':0,'key':os.environ['API_SERVER_KEY']}))
    if not await adapter.connect(): raise SystemExit(1)
    Path(os.environ['NED_EVAL_GATEWAY_PORT_FILE']).write_text(str(adapter._site._server.sockets[0].getsockname()[1]))
    await asyncio.Event().wait()
asyncio.run(serve())
"""
    node = """
import {startContainerCom} from '/opt/ned/scripts/container/com.mjs';
const app=await startContainerCom({origin:process.env.NED_COM_ORIGIN,
port:Number(new URL(process.env.NED_COM_ORIGIN).port),host:'127.0.0.1',
databasePath:process.env.NED_DATABASE_URL});
process.on('SIGTERM',()=>void app.close());
"""
    com_origin = f"http://127.0.0.1:{free_port()}"
    env.update(NED_COM_ORIGIN=com_origin)
    run_deadline = time.monotonic() + 420
    with contextlib.ExitStack() as children:
        gateway_process = children.enter_context(process(
            ["/opt/hermes/.venv/bin/python", "-c", gateway], env, project))

        def gateway_port():
            if gateway_process.poll() is not None:
                raise RuntimeError("Infrastructure: isolated Hermes gateway exited")
            return int(gateway_ready.read_text()) if gateway_ready.exists() else None

        gateway_origin = f"http://127.0.0.1:{wait(gateway_port, 20, 'Infrastructure: gateway unavailable')}"
        env.update(NED_API_URL=com_origin, NED_HERMES_URL=gateway_origin)
        request(gateway_origin, "/v1/capabilities", gateway_token)
        children.enter_context(process(["node", "--input-type=module", "-e", node], env, project))
        wait(lambda: listen(com_origin, "/api/v1/health", token), 15, "Infrastructure: COM unavailable")
        prefix = "/api/v1/chat/sessions"
        # Generic sessions skip the interactive planner configuration.
        opened = request(com_origin, f"{prefix}/fixed", token, {})
        session = opened["session"]["id"]
        if session != "nedcom-main" or opened.get("active_turn"):
            raise AssertionError("Expected fresh main Chat with no active turn")
        route = f"{prefix}/{session}"
        started = time.monotonic()
        turn = request(com_origin, route + "/chat", token,
                       {"input": manifest["request"] + f" The project is {project}."})["turn"]

        deadline = run_deadline
        snapshot = {}
        first_finished = {}
        timing = {}
        case = manifest.get("case", "delegated-completion")

        def mark(label):
            timing.setdefault(label, round(time.monotonic() - started, 3))

        def observe():
            goals, tasks = cli("goal", "list"), cli("task", "list")
            if goals:
                mark("goal")
            if len(tasks) > 1:
                mark("additional_task")
            workers, outputs, histories = {}, {}, {}
            for task in tasks:
                task_id = task["id"]
                attempts = cli("task", "attempts", task_id)
                if attempts.get("nextCursor"):
                    raise AssertionError("Unexpected unbounded task retries")
                workers[task_id] = []
                for attempt in attempts["data"]:
                    base = f"/api/core/v1/projects/{task['projectId']}/attempts/{attempt['id']}"
                    detail = request(com_origin, base, token)["data"]
                    if detail.get("runId"):
                        mark("worker")
                    result = request(com_origin, base + "/result", token)["data"]
                    if detail["state"] in {"awaiting_verification", "succeeded"} and result["complete"]:
                        mark("worker_returned")
                        first_finished.setdefault(detail["id"], round(time.monotonic() - started, 3))
                    workers[task_id].append({"id": detail["id"], "state": detail["state"],
                        "runId": detail.get("runId"), "sessionId": detail.get("sessionId"),
                        "errorCode": detail.get("errorCode"),
                        "bindings": [{k: b.get(k) for k in ("sessionId", "role", "parentSessionId")}
                                     for b in detail.get("bindings", [])],
                        "complete": result["complete"], "truncated": result["truncated"],
                        "evidence_count": len(result.get("evidence", [])),
                        "first_finished_observation_seconds": first_finished.get(detail["id"]),
                        "artifacts_in_result": [name for name in manifest["expected"] if name in (result.get("text") or "")]})
                delivery = cli("task", "delivery", task_id) or {}
                outputs[task_id] = [{"id": o["id"], "kind": o["kind"],
                    "matches": [name for name, text in manifest["expected"].items()
                                if o.get("text") == text]}
                    for o in delivery.get("outputs", [])]
                histories[task_id] = [{k: event.get(k) for k in ("type", "actor", "createdAt")}
                                      for event in cli("task", "history", task_id)]
            goal_history = {g["id"]: [{k: e.get(k) for k in ("type", "actor", "createdAt")}
                                      for e in cli("goal", "history", g["id"])] for g in goals}
            files = {}
            for name, text in {**manifest["inputs"], **manifest["expected"]}.items():
                file = project / name
                try:
                    descriptor = os.open(file, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
                    with os.fdopen(descriptor, "rb") as handle:
                        info = os.fstat(handle.fileno())
                        data = handle.read(65536) if stat.S_ISREG(info.st_mode) and info.st_size < 65536 else None
                except OSError:
                    # Missing/replaced files during active work are an observation, not harness failure.
                    data = None
                files[name] = {"matches": data == text.encode(),
                               "sha256": hashlib.sha256(data).hexdigest() if data is not None else None}
            fields = ("id", "projectId", "parentId", "goalId", "status", "assignee")
            return {"goals": [{k: g.get(k) for k in fields} for g in goals],
                    "tasks": [{k: t.get(k) for k in fields} for t in tasks],
                    "workers": workers, "outputs": outputs, "histories": histories,
                    "goal_history": goal_history, "files": files}

        def unmet(state):
            failures = []
            goals, tasks = state["goals"], state["tasks"]
            if len(goals) != 1 or goals[0]["status"] != "done":
                failures.append("one explicitly completed goal")
            if case == "chat-single-outcome":
                if len(tasks) != 1:
                    failures.append("one scoped task")
            elif not 2 <= len(tasks) <= 6:
                failures.append("small multi-task breakdown")
            if not goals or any(t["goalId"] != goals[0]["id"] for t in tasks):
                failures.append("task membership in the outcome goal")
            worker_sessions = set()
            matched_outputs = set()
            child_done_times = []
            for task in tasks:
                task_id = task["id"]
                if task["status"] != "done":
                    failures.append(f"completed task {task_id}")
                attempts = state["workers"][task_id]
                if len(attempts) != 1:
                    failures.append(f"one real worker attempt for {task_id}")
                for attempt in attempts:
                    sessions = {b["sessionId"] for b in attempt["bindings"] if b["role"] == "worker"}
                    if not attempt["runId"] or attempt["sessionId"] not in sessions or session in sessions or sessions & worker_sessions:
                        failures.append(f"distinct bound subagent run for {task_id}")
                    worker_sessions.update(sessions)
                    if attempt["state"] != "succeeded" or not attempt["complete"] or attempt["truncated"] or not attempt["evidence_count"]:
                        failures.append(f"verified complete worker result for {task_id}")
                events = state["histories"][task_id]
                completed = [e for e in events if e["type"] == "completed"]
                if len(completed) != 1 or completed[0]["actor"] != task["assignee"]:
                    failures.append(f"owned completion history for {task_id}")
                else:
                    child_done_times.append(completed[0]["createdAt"])
                if not state["outputs"][task_id]:
                    failures.append(f"saved output for {task_id}")
                for output in state["outputs"][task_id]:
                    for name in output["matches"]:
                        if any(name in a["artifacts_in_result"] for a in attempts):
                            matched_outputs.add(name)
            if matched_outputs != set(manifest["expected"]):
                failures.append("separate exact document outputs backed by worker results")
            if any(not record["matches"] for record in state["files"].values()):
                failures.append("exact generated bytes and unchanged input/sentinel")
            if goals:
                closed = [e for e in state["goal_history"][goals[0]["id"]] if e["type"] == "completed"]
                if len(closed) != 1 or len(child_done_times) != len(tasks) or any(t > closed[0]["createdAt"] for t in child_done_times):
                    failures.append("goal closed after verified task completions")
            return failures

        # Full CLI snapshots spawn several processes. Keep them off the initial
        # timing path, then verify the entire history and delivery as usual.
        project_route = f"/api/core/v1/projects/{project_id}"
        while time.monotonic() - started < 30:
            current = request(com_origin, f"{route}/turns/{turn['id']}", token)
            if current.get("stream", {}).get("text", "").strip():
                mark("visible_text")
            if current["turn"]["status"] != "pending":
                break
            if "goal" not in timing:
                work = request(com_origin, project_route + "/work", token)["data"]
                if any(item["type"] == "goal" for item in work["items"]):
                    mark("goal")
            if "worker" not in timing:
                attempts = request(com_origin, project_route + "/attempts", token)["data"]
                if any(a.get("runId") and a.get("sessionId") and a["sessionId"] != session for a in attempts):
                    mark("worker")
            if "worker" in timing:
                break
            time.sleep(0.25)

        chat_status = "pending"
        while True:
            current = request(com_origin, f"{route}/turns/{turn['id']}", token)
            chat_status = current["turn"]["status"]
            if current.get("stream", {}).get("text", "").strip():
                mark("visible_text")
            snapshot = observe()
            failures = unmet(snapshot)
            if chat_status != "completed":
                failures.append("intake Chat turn completed")
            if not failures or time.monotonic() >= deadline:
                break
            time.sleep(1)
        if case == "discovered-follow-up" and (
                "worker_returned" not in timing or "additional_task" not in timing
                or timing["additional_task"] < timing["worker_returned"]):
            failures.append("observed follow-up after first worker returned")
        reply = current.get("message", {}).get("content", "")
        reply = reply if isinstance(reply, str) else ""
        reply_checks = {
            "nonempty": bool(reply.strip()),
            "expected_files_named": [name for name in manifest["expected"] if name in reply],
            "private_batch_marker": "ASYNC DELEGATION BATCH" in reply,
        }
        if not reply_checks["nonempty"] or reply_checks["private_batch_marker"]:
            failures.append("nonempty main Chat answer without private delegation markers")
        if case == "chat-single-outcome" and "greeting.txt" not in reply_checks["expected_files_named"]:
            failures.append("verified document named in main Chat")
        missed = [label for label in ("visible_text", "goal", "worker") if timing.get(label, 11) > 10]
        report = {"case": case, "main_chat_final_reply": reply_checks,
                  "latency_misses": missed, "first_observed_seconds": timing, "status": "failed" if failures else "passed",
                  "elapsed_seconds": round(time.monotonic() - started, 3),
                  "chat_session": session, "chat_status": chat_status, "unmet": failures, "actual_readbacks": snapshot}
        def private_identity_summary(value):
            if isinstance(value, list):
                return [private_identity_summary(item) for item in value]
            if not isinstance(value, dict):
                return value
            names = {"sessionId": "worker_ref", "parentSessionId": "parent_ref",
                     "runId": "run_ref", "chat_session": "intake_ref"}
            return {names.get(key, key):
                    (hashlib.sha256(item.encode()).hexdigest() if isinstance(item, str) else None)
                    if key in names else private_identity_summary(item)
                    for key, item in value.items()}
        # Actual identities are compared above; only private fingerprints leave the fixture.
        print(json.dumps(private_identity_summary(report), separators=(",", ":")), flush=True)
        if failures:
            raise AssertionError("NED did not complete the delegated outcome: " + "; ".join(failures))


if __name__ == "__main__":
    main()
