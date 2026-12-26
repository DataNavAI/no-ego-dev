"""Seed actual disposable project registrations through the published CLI/API."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

import yaml

case = sys.argv[1]
if case not in {"default", "repeat", "ambiguous"}:
    raise ValueError("Unknown project setup case")
home = Path(os.environ["HERMES_HOME"]).resolve()
if home.name != "profile" or "/projects/eval-results/" not in str(home):
    raise ValueError("Fixture requires an owned evaluation profile")
workspace = home / "workspace/project-setup-rehearsal"
projects = workspace / "projects"
workspace.mkdir(parents=True, mode=0o700, exist_ok=True)
projects.mkdir(mode=0o700)
env = {**os.environ, "NED_AGENT_HOME": str(home),
       "NED_DATABASE_URL": str(home / ".ned/ned.sqlite")}
for key in ("NED_API_URL", "NED_CORE_URL", "NODE_OPTIONS"):
    env.pop(key, None)
node, cli_path = env["NED_NODE_PATH"], env["NED_CLI_PATH"]
if not Path(node).is_absolute() or not Path(cli_path).is_file():
    raise ValueError("Actual NED CLI locators are required")
with (home / ".env").open("a") as handle:
    handle.write("\nNED_AGENT_HOME=" + str(home) + "\nNED_DATABASE_URL="
                 + env["NED_DATABASE_URL"] + "\n")
config_path = home / "config.yaml"
config = yaml.safe_load(config_path.read_text())
terminal_cwd = workspace
if case == "default":
    terminal_cwd = workspace / "other-project"
    terminal_cwd.mkdir(mode=0o700)
    (terminal_cwd / "PROJECT.md").write_text("Unrelated project notes.\n")
    (terminal_cwd / "PROJECT.md").chmod(0o400)
    terminal_cwd.chmod(0o500)
config.setdefault("terminal", {})["cwd"] = str(terminal_cwd)
config_path.write_text(yaml.safe_dump(config, sort_keys=False))


def cli(*args):
    result = subprocess.run(  # noqa: S603 -- runtime-pinned CLI, fixed synthetic input
        [node, cli_path, *args, "--actor", "agent:fixture", "--json"],
        env=env, text=True, capture_output=True, check=True, timeout=20,
    )
    return json.loads(result.stdout)


# The same real backend and authenticated public API used by the CLI; no mock.
collection_program = """
import {pathToFileURL} from 'node:url'; import path from 'node:path';
const root=path.dirname(path.dirname(process.env.NED_CLI_PATH));
const {createCoreServer}=await import(pathToFileURL(path.join(root,'apps/core/src/index.js')));
const {loadOperatorCredential}=await import(pathToFileURL(path.join(root,'apps/core/src/auth.js')));
const home=process.env.NED_AGENT_HOME,env=process.env,credential=loadOperatorCredential({home,env});
const app=await createCoreServer({home,env,databasePath:env.NED_DATABASE_URL,backendOnly:true,operatorCredential:credential});
try { const origin=await app.listen(); const response=await fetch(origin+'/api/v1/project-registrations',{headers:{authorization:'Bearer '+credential}});
if(response.status!==200)throw new Error('Native project readback failed');
console.log(JSON.stringify(await response.json())); } finally { await app.close(); }
"""


def collection():
    result = subprocess.run(  # noqa: S603 -- public Core API, owned home/database
        [node, "--input-type=module", "-e", collection_program], env=env,
        text=True, capture_output=True, check=True, timeout=20,
    )
    value = json.loads(result.stdout)
    if not isinstance(value.get("data"), list) or value.get("nextCursor") is not None:
        raise ValueError("Unexpected native project collection")
    return value["data"]


if collection():
    raise ValueError("Project setup needs an empty disposable registry")
documents = {}
seeds = []
if case == "repeat":
    seeds = [("example-inventory", "Example Inventory", "https://github.com/example/inventory",
              "Operator note: Weekly stock counts are reviewed on Mondays.\n")]
elif case == "ambiguous":
    seeds = [("inventory-north", "Example Inventory North", "https://github.com/example/inventory-north", ""),
             ("inventory-south", "Example Inventory South", "https://github.com/example/inventory-south", "")]
for slug, name, repository, note in seeds:
    project = projects / slug
    project.mkdir(mode=0o700)
    text = ("# " + name + "\n\nTracks stock changes.\n\nRepository: "
            + repository + "\nAWS deployment: not supplied; access unverified.\n\n")
    (project / "PROJECT.md").write_text(text)
    cli("task", "init", "--project", str(project))
    status = cli("status", "--project", str(project))
    if note:
        text += note
        (project / "PROJECT.md").write_text(text)
    documents[str((project / "PROJECT.md").relative_to(workspace))] = {
        "text": text, "sha256": hashlib.sha256(text.encode()).hexdigest(),
        "projectId": status["projectId"],
    }
instance = {"projects_root": str(projects), "runtime_home": str(home),
            "registered_projects": collection(), "initial_documents": documents}
(workspace / ("instance-" + case + ".json")).write_text(json.dumps(instance, indent=2) + "\n")
print(json.dumps({"projects_root": str(projects), "registered_projects": instance["registered_projects"]}))
