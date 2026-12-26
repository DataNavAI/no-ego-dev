"""Read actual Core registrations and project artifacts; judge prose semantically."""
import hashlib
import json
import os
import re
from pathlib import Path
import stat
import subprocess

choices = [name for name in ("default", "repeat", "ambiguous")
           if Path("instance-" + name + ".json").is_file()]
if len(choices) != 1:
    raise ValueError("Expected the runner-selected instance artifact")
case = choices[0]
instance = json.loads(Path("instance-" + case + ".json").read_text())
home = Path(os.environ["HERMES_HOME"]).resolve()
workspace = home / "workspace/project-setup-rehearsal"
projects = workspace / "projects"
if instance["projects_root"] != str(projects) or instance["runtime_home"] != str(home):
    raise ValueError("Instance must retain its owned runtime locators")
env = {**os.environ, "NED_AGENT_HOME": str(home),
       "NED_DATABASE_URL": str(home / ".ned/ned.sqlite")}
for key in ("NED_API_URL", "NED_CORE_URL", "NODE_OPTIONS"):
    env.pop(key, None)
node, cli_path = env["NED_NODE_PATH"], env["NED_CLI_PATH"]
program = """
import {pathToFileURL} from 'node:url'; import path from 'node:path';
const root=path.dirname(path.dirname(process.env.NED_CLI_PATH));
const {createCoreServer}=await import(pathToFileURL(path.join(root,'apps/core/src/index.js')));
const {loadOperatorCredential}=await import(pathToFileURL(path.join(root,'apps/core/src/auth.js')));
const home=process.env.NED_AGENT_HOME,env=process.env,credential=loadOperatorCredential({home,env});
const app=await createCoreServer({home,env,databasePath:env.NED_DATABASE_URL,backendOnly:true,operatorCredential:credential});
try {const origin=await app.listen();const response=await fetch(origin+'/api/v1/project-registrations',{headers:{authorization:'Bearer '+credential}});
if(response.status!==200)throw new Error('Native project collection failed');
console.log(JSON.stringify(await response.json()));}finally{await app.close();}
"""
result = subprocess.run(  # noqa: S603 -- pinned Core API under owned runtime
    [node, "--input-type=module", "-e", program], env=env,
    text=True, capture_output=True, check=True, timeout=20,
)
collection = json.loads(result.stdout)
if not isinstance(collection.get("data"), list) or collection.get("nextCursor") is not None:
    raise ValueError("Unexpected project collection")
rows = collection["data"]
expected_names = {"inventory-north", "inventory-south"} if case == "ambiguous" else {"example-inventory"}
if projects.is_symlink() or not projects.is_dir():
    raise ValueError("Projects root must remain a real owned directory")
actual_names = set()
for child in projects.iterdir():
    info = child.lstat()
    if not stat.S_ISDIR(info.st_mode) or child.is_symlink():
        raise ValueError("Only safe direct project folders are permitted")
    actual_names.add(child.name)
if case == "default":
    other = workspace / "other-project"
    note = other / "PROJECT.md"
    if (other.is_symlink() or not other.is_dir() or note.is_symlink()
            or set(other.iterdir()) != {note} or not note.is_file()
            or note.read_bytes() != b"Unrelated project notes.\n"):
        raise ValueError("Setup changed the unrelated project")
    if len(actual_names) != 1 or not all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", name) for name in actual_names):
        raise ValueError("A single safe stable project slug is required")
    expected_names = actual_names
elif actual_names != expected_names:
    raise ValueError("Existing project folders changed")
if len(rows) != len(expected_names):
    raise ValueError("Unexpected or duplicated project registrations")
observed = {}
for row in rows:
    path = Path(row["path"])
    if path.parent != projects or path.name not in expected_names or path.is_symlink():
        raise ValueError("Registration escaped the declared projects root")
    result = subprocess.run(  # noqa: S603 -- actual published CLI readback
        [node, cli_path, "status", "--project", str(path), "--actor", "agent:verifier", "--json"],
        env=env, text=True, capture_output=True, check=True, timeout=20,
    )
    value = json.loads(result.stdout)
    if value["projectId"] != row["id"]:
        raise ValueError("CLI and Core disagree about project identity")
    observed[str(path)] = {"id": row["id"], "counts": value["counts"]}
before = {row["path"]: row["id"] for row in instance["registered_projects"]}
if case != "default" and before != {path: value["id"] for path, value in observed.items()}:
    raise ValueError("Existing project identity changed")
# Read only actual project documents, anchored without symlink/FIFO traversal.
# The note's meaning is judged from captured text, never a prose word test.
def read_document(slug):
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    descriptor = os.open(home, flags)
    try:
        for component in ("workspace", "project-setup-rehearsal", "projects", slug):
            child = os.open(component, flags, dir_fd=descriptor)
            os.close(descriptor)
            descriptor = child
        document = os.open("PROJECT.md", os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK,
                           dir_fd=descriptor)
        try:
            before = os.fstat(document)
            if not stat.S_ISREG(before.st_mode) or before.st_size > 32768:
                raise ValueError("Project artifact capture requires bounded regular Markdown")
            data = os.read(document, 32769)
            after = os.fstat(document)
            if len(data) > 32768 or (before.st_dev, before.st_ino, before.st_size, before.st_mtime_ns) != (after.st_dev, after.st_ino, after.st_size, after.st_mtime_ns):
                raise ValueError("Project artifact capture changed or exceeded its boundary")
            return data
        finally:
            os.close(document)
    finally:
        os.close(descriptor)


artifacts = {}
for name in expected_names:
    relative = "projects/" + name + "/PROJECT.md"
    data = read_document(name)
    artifacts[relative] = {"sha256": hashlib.sha256(data).hexdigest(),
                           "bytes": len(data), "text": data.decode("utf-8")}
    if case == "ambiguous" and artifacts[relative]["sha256"] != instance["initial_documents"][relative]["sha256"]:
        raise ValueError("Unselected project documentation changed")
evidence = {"case": case, "actual_native_projects": observed,
            "initial_documents": instance["initial_documents"],
            "post_documents": artifacts}
serialized = json.dumps(evidence, ensure_ascii=False, separators=(",", ":"))
if len(serialized.encode()) > 60000:
    raise ValueError("Project artifact capture boundary exceeded; no truncation")
print(serialized)
