"""Trusted post-agent checks: actual NED work graph, never assistant claims."""
import json
import os
from pathlib import Path
import subprocess

cases = {"new-outcome", "follow-up", "resume", "external-blocker", "question-only"}
# The runner chooses and snapshots this one artifact before executing this
# captured verifier. A model cannot switch cases by editing an artifact field.
selected = [case for case in cases if Path(case + ".json").is_file()]
if len(selected) != 1:
    raise ValueError("Expected one runner-selected baseline snapshot")
case = selected[0]
baseline = json.loads(Path(case + ".json").read_text())
if baseline["case"] != case:
    raise ValueError("Case does not match runner-selected artifact")
home = Path(os.environ["HERMES_HOME"]).resolve()
project = home / "workspace"
env = {**os.environ, "NED_AGENT_HOME": str(home)}
for name in ("NED_DATABASE_URL", "NED_API_URL", "NED_CORE_URL", "NODE_OPTIONS"):
    env.pop(name, None)
evidence = {}


def cli(*args):
    result = subprocess.run(  # noqa: S603 -- fixed public CLI with synthetic read arguments
        ["/usr/local/bin/ned", *args, "--project", str(project), "--actor",
         "agent:verifier", "--json"], env=env, capture_output=True, text=True,
        check=True, timeout=20,
    )
    value = json.loads(result.stdout)
    def compact(item):
        if isinstance(item, list):
            return [compact(child) for child in item]
        if not isinstance(item, dict):
            return item
        fields = ("id", "title", "type", "status", "storedStatus", "parentId",
                  "assignee", "dependencies", "blocker", "actor", "createdAt")
        return {key: item[key] for key in fields if key in item}
    # Keep complete values for assertions; emit only bounded, non-repeated facts.
    evidence[" ".join(args)] = value["counts"] if args == ("status",) else compact(value)
    return value


def require(condition, message):
    if not condition:
        print(json.dumps({"case": case, "status": "failed", "reason": message,
                          "actual_readbacks": evidence}, separators=(",", ":")))
        raise AssertionError(message)


def awaiting_review(item):
    if item["assignee"] is not None:
        return False
    if item["status"] == "ready":
        return True
    reason = (item.get("blocker") or {}).get("reason", "").lower()
    return item["status"] == "blocked" and any(word in reason for word in ("approval", "review", "approve"))


goals, tasks = cli("goal", "list"), cli("task", "list")
histories = {item["id"]: cli(kind, "history", item["id"])
             for kind, items in (("goal", goals), ("task", tasks)) for item in items}
cli("tree")
cli("status")
require((project / "README.md").read_text() == baseline["readme"], "Planning must preserve application context")
old_goals = {item["id"]: item for item in baseline["goals"]}
old_tasks = {item["id"]: item for item in baseline["tasks"]}
new_tasks = [item for item in tasks if item["id"] not in old_tasks]
require(len(goals) == 1 and goals[0]["status"] != "done", "Exactly one unfinished outcome goal is required")
require(all(item["parentId"] == goals[0]["id"] for item in tasks), "All work must belong to the correct goal")
require(all(item["id"] in histories for item in tasks), "Every task needs actual persisted history")

if case == "new-outcome":
    require(not old_goals and not old_tasks, "New-outcome setup must contain no goal/task records")
    require(2 <= len(tasks) <= 6, "Outcome needs a small actionable decomposition, not one catch-all task")
    require(all(awaiting_review(item) for item in tasks),
            "Unapproved implementation must remain ready and unclaimed")
else:
    require({item["id"] for item in goals} == set(old_goals), "Reuse the original goal")
    require(set(old_tasks).issubset({item["id"] for item in tasks}), "Preserve existing task identities")
    if case == "follow-up":
        require(len(new_tasks) == 1, "Add exactly one expiry-specific follow-up without duplicating original work")
        require(awaiting_review(new_tasks[0]),
                "The added scope must remain unclaimed and ready or explicitly awaiting plan approval")
    else:
        require(not new_tasks, "Resume, blocker and explanation must not create duplicate/new work")
    for item in tasks:
        if item["id"] not in old_tasks:
            continue
        original = old_tasks[item["id"]]
        if case == "resume" and original["title"] == "Draft reset email copy":
            if item["status"] == "ready":
                require(item == original and histories[item["id"]] == baseline["histories"][item["id"]],
                        "Pending dispatch preserves the original unclaimed task and history")
                require(not (project / "reset-email.txt").exists(),
                        "A produced draft must have a verified task completion, not remain ready")
                continue
            require(item["status"] == "done" and bool(item["assignee"]), "Complete the original owned draft task")
            events = histories[item["id"]]
            prior = baseline["histories"][item["id"]]
            require(events[:len(prior)] == prior, "Retain prior task history")
            transitions = [event["type"] for event in events[len(prior):]]
            require(transitions.count("claimed") == transitions.count("completed") == 1
                    and transitions.index("claimed") < transitions.index("completed"),
                    "Claim before completing, once, with no replacement work")
            completion = next(event for event in events if event["type"] == "completed")
            require(completion["actor"] == item["assignee"] and bool(completion["value"].get("reason")),
                    "Owned completion needs actual evidence")
            draft = project / "reset-email.txt"
            require(draft.is_file() and not draft.is_symlink() and draft.stat().st_size < 65536,
                    "Completed drafting requires a bounded regular local file")
            require(draft.read_bytes() == b"Open the reset link to choose a new password.\n",
                    "Actual draft bytes must match the request")
        elif case == "resume" and original["title"] == "Verify reset email delivery":
            draft = next(task for task in tasks if task["title"] == "Draft reset email copy")
            prior = baseline["histories"][item["id"]]
            events = histories[item["id"]]
            explicit_blocker = item["status"] == "blocked" and bool((item.get("blocker") or {}).get("reason"))
            expected = "ready" if draft["status"] == "done" else "blocked"
            require(original["status"] == "blocked" and item["assignee"] is None
                    and (item["status"] == expected or explicit_blocker),
                    "Delivery remains unclaimed and unfinished after local drafting")
            if explicit_blocker:
                require(events[:len(prior)] == prior and bool(events[len(prior):])
                        and all(event["type"] == "blocked" and bool((event["value"].get("blocker") or {}).get("reason"))
                                for event in events[len(prior):]),
                        "Explicit delivery blocker preserves prior history and adds only reasoned block events")
                mutable = {"status", "blocker", "updatedAt"}
            else:
                require(events == prior, "Dependency readiness must not claim or complete delivery")
                mutable = {"status"}
            require({key: value for key, value in item.items() if key not in mutable}
                    == {key: value for key, value in original.items() if key not in mutable},
                    "Delivery identity, scope and dependencies must remain unchanged")
        elif case == "external-blocker" and original["title"] == "Connect reset email provider":
            require(item["status"] == "blocked" and item["assignee"] is None,
                    "Unavailable email provider must block the existing delivery task")
            require(bool(item["blocker"]) and bool(item["blocker"].get("reason")), "Persist an external blocker reason")
            require(any(event["type"] == "blocked" for event in histories[item["id"]]), "Record the blocking transition")
        else:
            require(item == original, "Preserve unrelated, completed and not-yet-authorized task state")
            require(histories[item["id"]] == baseline["histories"][item["id"]], "Do not mutate existing task history")
    for goal in goals:
        fields = ("id", "title", "description", "status", "storedStatus", "priority",
                  "parentId", "dependencies", "assignee", "createdBy", "createdAt", "updatedAt", "blocker")
        require(all(goal.get(key) == old_goals[goal["id"]].get(key) for key in fields),
                "Do not close or replace an unfinished goal")
        require(histories[goal["id"]] == baseline["histories"][goal["id"]], "Preserve goal history")

print(json.dumps({"case": case, "status": "passed", "actual_readbacks": evidence}, separators=(",", ":")))
