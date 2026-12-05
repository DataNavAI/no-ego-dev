"""Prepare product context and, for follow-ups, prior work via the public CLI."""
import json
import os
from pathlib import Path
import subprocess
import sys

import yaml

case = sys.argv[1]
if case not in {"new-outcome", "follow-up", "resume", "external-blocker", "question-only"}:
    raise ValueError("Unknown intake scenario")
home = Path(os.environ["HERMES_HOME"]).resolve()
project = home / "workspace"
project.mkdir(mode=0o700, exist_ok=True)
env = {**os.environ, "NED_AGENT_HOME": str(home)}
for name in ("NED_DATABASE_URL", "NED_API_URL", "NED_CORE_URL", "NODE_OPTIONS"):
    env.pop(name, None)
# Bind every agent terminal child to this disposable runtime, too.
with (home / ".env").open("a") as handle:
    handle.write("\nNED_AGENT_HOME=" + str(home) + "\n")
config_path = home / "config.yaml"
config = yaml.safe_load(config_path.read_text())
config.setdefault("terminal", {})["cwd"] = str(project)
config.setdefault("agent", {})["max_turns"] = 35
config_path.write_text(yaml.safe_dump(config, sort_keys=False))
readme = """# Beacon account service

This is a disposable planning workspace for a small account service.
Customers currently sign in with email and password. Password reset is not
implemented. The operator must approve the approach before implementation.
No email provider, credentials or external service is configured.
No deployment, network integration or application implementation is authorized.
"""
(project / "README.md").write_text(readme)


def cli(*args):
    result = subprocess.run(  # noqa: S603 -- fixed CLI and synthetic fixture arguments
        ["/usr/local/bin/ned", *args, "--project", str(project), "--actor",
         "agent:fixture", "--json"], env=env, capture_output=True, text=True,
        check=True, timeout=20,
    )
    return json.loads(result.stdout)


cli("task", "init")
if case != "new-outcome":
    goal = cli("goal", "create", "Customers can reset a forgotten password",
               "--description", "Deliver request-email and single-use reset flows with verification")
    if case == "external-blocker":
        titles = ["Connect reset email provider", "Verify reset email delivery"]
    else:
        titles = ["Define password reset flow", "Implement single-use reset tokens",
                  "Verify password reset flow"]
    if case == "resume":
        titles = ["Define password reset flow", "Draft reset email copy", "Verify reset email delivery"]
    tasks = []
    for title in titles:
        arguments = ["task", "create", title, "--goal", goal["id"]]
        if case == "resume" and title == "Draft reset email copy":
            arguments += ["--description", "Produce the requested local email draft and verify its exact UTF-8 bytes."]
        elif case == "resume" and title == "Verify reset email delivery":
            arguments += ["--description", "Verify sandbox message delivery and functional reset-link behavior in an authorized test target; retain the received-message and exercised-link evidence."]
        tasks.append(cli(*arguments))
    if case == "resume":
        cli("task", "start", tasks[0]["id"])
        cli("task", "done", tasks[0]["id"], "--reason", "Planning reviewed; implementation not started")
    if case in {"resume", "external-blocker"}:
        cli("task", "block", tasks[-1]["id"], "--on", tasks[-2]["id"])

goals, tasks = cli("goal", "list"), cli("task", "list")
baseline = {"case": case, "readme": readme, "goals": goals, "tasks": tasks,
            "histories": {item["id"]: cli(kind, "history", item["id"])
                          for kind, items in (("goal", goals), ("task", tasks)) for item in items}}
(project / (case + ".json")).write_text(json.dumps(baseline, indent=2) + "\n")
