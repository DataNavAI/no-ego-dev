#!/usr/bin/env python3
"""Promote one owned local NED container from verified no-ego-dev main."""
import argparse
import fcntl
import json
import os
import re
from pathlib import Path
import subprocess
import tempfile
import time
import uuid

ROOT = Path.home() / ".local/share/ned-local-container"
CONTAINER = "ned-local-mac"
CONTEXT = "colima-ned-staging"
REPOSITORY = "DataNavAI/no-ego-dev"
SOURCE = "https://github.com/" + REPOSITORY + ".git"
LABEL = "org.no-ego-dev.local-owner"
REVISION = "org.opencontainers.image.revision"
GENERATION = "org.no-ego-dev.local-generation"
INSTANCE = "org.no-ego-dev.local-instance"
HUB_ORIGIN = "https://staging.ned.datanav.app"
HUB_NAME = "andrew-local-ned"
HUB_ACCOUNT = "andrew.knoom@gmail.com"
HUB_VOLUME = "ned-local-mac-hub-andrew"
HUB_MOUNT = "/run/ned-hub"
HUB_TOKEN = HUB_MOUNT + "/token"
DATA = ("/opt/data", "/var/lib/ned", "/projects")
WRITE_SAFE_ROOTS = ":".join((DATA[0], DATA[2]))
JOURNAL = ROOT / "promotion.json"
MAINTENANCE = "/opt/ned/scripts/container/local-maintenance.mjs"


def command(*args, timeout=30, **options):
    return subprocess.run(args, timeout=timeout, check=True, text=True,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, **options).stdout.strip()


def docker(*args, **options):
    return command("docker", "--context", CONTEXT, *args, **options)


def inspect(name):
    found = docker("container", "ls", "-a", "--filter", f"name=^/{name}$", "--format", "{{.Names}}")
    if not found:
        return None
    item = json.loads(docker("container", "inspect", name))[0]
    if item["Config"]["Labels"].get(LABEL) != CONTAINER:
        raise RuntimeError("The configured container is owned by a different deployment")
    return item


def save(value):
    temporary = JOURNAL.with_suffix(".tmp")
    with temporary.open("w") as f:
        json.dump(value, f)
        f.flush()
        os.fsync(f.fileno())
    temporary.replace(JOURNAL)


def lease(name, action, request):
    result = json.loads(docker("exec", "--user", "hermes", name, "node", MAINTENANCE, action,
                               json.dumps(request, separators=(",", ":"))))
    if any(result.get(key) != request[key] for key in ("requestId", "instanceId", "generation")):
        raise RuntimeError("Maintenance response belongs to a different container generation")
    return result


def settle():
    if not JOURNAL.exists():
        return
    state = json.loads(JOURNAL.read_text())
    current = inspect(CONTAINER)
    previous = inspect(state["previous"])
    if previous:
        if previous["Id"] != state["old"]:
            raise RuntimeError("Rollback container identity changed")
        if current:
            if current["Config"]["Labels"].get(REVISION) != state["revision"]:
                raise RuntimeError("Candidate container identity changed")
            if current["State"]["Running"]:
                docker("stop", "--time", "30", CONTAINER, timeout=45)
            docker("rename", CONTAINER, state["previous"] + "-failed")
        docker("rename", state["previous"], CONTAINER)
        current = inspect(CONTAINER)
    if not current or current["Id"] != state["old"]:
        raise RuntimeError("Cannot identify the original container for recovery")
    if not current["State"]["Running"]:
        docker("start", CONTAINER)
    for _ in range(30):
        try:
            result = lease(CONTAINER, "release", state["lease"])
            if result.get("released") is True:
                journal_done()
                return
        except subprocess.CalledProcessError:
            pass
        time.sleep(1)
    raise RuntimeError("Previous generation restarted, but its maintenance lease is still unverified")


def journal_done():
    JOURNAL.unlink()


def verified_revision(repo):
    command("git", "-C", repo, "fetch", "--no-tags", SOURCE, "refs/heads/main", timeout=120)
    revision = command("git", "-C", repo, "rev-parse", "FETCH_HEAD")
    output = command("gh", "run", "list", "-R", REPOSITORY, "--branch", "main", "--commit", revision,
                     "--event", "push", "--limit", "20", "--json", "databaseId,name,status,conclusion")
    runs = json.loads(output)
    for workflow in ("NED CLI", "Smoke test"):
        current = max((row for row in runs if row["name"] == workflow),
                      key=lambda row: row["databaseId"], default=None)
        if not current or current["status"] != "completed" or current["conclusion"] != "success":
            return None
    return revision


def build(repo, revision):
    tag = "ned-local-build:" + revision
    with tempfile.TemporaryFile() as archive:
        subprocess.run(["git", "-C", repo, "archive", revision], check=True, stdout=archive)
        archive.seek(0)
        docker("build", "--build-arg", f"NED_BUILD_REVISION={revision}", "--label", f"{REVISION}={revision}", "--tag", tag, "-", stdin=archive, timeout=1800)
    image = json.loads(docker("image", "inspect", tag))[0]
    if image["Config"]["Labels"][REVISION] != revision:
        raise RuntimeError("Built image has the wrong revision")
    return image["Id"]


def hub_configuration_matches(container):
    env = dict(entry.split("=", 1) for entry in container["Config"].get("Env", []) if "=" in entry)
    return (env.get("NED_INSTANCE_NAME") == HUB_NAME
            and env.get("NED_HUB_URL") == HUB_ORIGIN
            and env.get("NED_HUB_TOKEN_FILE") == HUB_TOKEN
            and any(item["Destination"] == HUB_MOUNT and item["Type"] == "volume"
                    and item.get("Name") == HUB_VOLUME and item["RW"] is False
                    for item in container["Mounts"]))


def write_policy_matches(container):
    return f"HERMES_WRITE_SAFE_ROOT={WRITE_SAFE_ROOTS}" in container["Config"].get("Env", [])


def verify_hub_account(image):
    check = """
const {constants, openSync, fstatSync, readSync, closeSync} = require('node:fs');
const [origin, tokenPath, account] = process.argv.slice(1);
async function verify() {
  const fd = openSync(tokenPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  let token;
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o077) || info.size > 520)
      throw new Error();
    const buffer = Buffer.alloc(521);
    const count = readSync(fd, buffer, 0, buffer.length, 0);
    if (count > 520) throw new Error();
    token = buffer.subarray(0, count).toString('utf8').trim();
    if (!token) throw new Error();
  } finally {
    closeSync(fd);
  }
  const response = await fetch(new URL('/api/oauth/token', origin), {
    headers: {Authorization: 'Bearer ' + token},
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || (await response.json()).account?.email?.toLowerCase() !== account)
    throw new Error();
}
verify().catch(() => { process.exitCode = 1; });
"""
    # Docker can initialize a named volume implicitly. Verify custody before mounting it.
    try:
        docker("volume", "inspect", HUB_VOLUME)
        docker("run", "--rm", "--user", "hermes", "--entrypoint", "node",
               "--mount", f"type=volume,source={HUB_VOLUME},target={HUB_MOUNT},readonly,volume-nocopy",
               image, "-e", check, HUB_ORIGIN, HUB_TOKEN, HUB_ACCOUNT, timeout=30)
    except subprocess.SubprocessError:
        raise RuntimeError(f"Could not verify the staging Hub credential for {HUB_ACCOUNT}") from None


def workload_options(current):
    """Carry only a complete, owned, read-only workload binding across upgrades."""
    mount = "/run/ned-aws-workload"
    volume = CONTAINER + "-aws-workload"
    keys = ("NED_AWS_WORKLOAD_ROLE_ARN", "NED_AWS_WORKLOAD_PROFILE", "NED_AWS_WORKLOAD_CONFIG_FILE")
    env = dict(entry.split("=", 1) for entry in current["Config"].get("Env", []) if "=" in entry)
    mounts = [item for item in current["Mounts"] if item["Destination"] == mount]
    if not mounts and not any(key in env for key in keys):
        return []
    if (len(mounts) != 1 or mounts[0].get("Name") != volume or mounts[0].get("Type") != "volume"
            or mounts[0].get("RW") is not False or env.get(keys[2]) != mount + "/config"
            or not re.fullmatch(r"arn:aws:iam::\d{12}:role/[A-Za-z0-9_+=,.@/-]{1,510}", env.get(keys[0], ""))
            or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", env.get(keys[1], ""))
            or docker("volume", "inspect", "--format", '{{index .Labels "org.no-ego-dev.local-owner"}}', volume) != CONTAINER):
        raise RuntimeError("Cannot verify the existing AWS workload binding")
    options = ["--mount", f"type=volume,source={volume},target={mount},readonly,volume-nocopy"]
    for key in keys:
        options.extend(["--env", f"{key}={env[key]}"])
    return options


def run(revision, image, instance, generation, volumes, workload=()):
    args = ["run", "-d", "--name", CONTAINER, "--restart", "unless-stopped", "--stop-timeout", "30",
            "--label", f"{LABEL}={CONTAINER}", "--label", f"{REVISION}={revision}",
            "--label", f"{GENERATION}={generation}", "--label", f"{INSTANCE}={instance}",
            "--env-file", str(ROOT / "runtime.env"), "--publish", "127.0.0.1:18793:8787",
            "--env", "NED_LOCAL_MAINTENANCE=1", "--env", f"NED_MANAGED_INSTANCE_ID={instance}",
            "--env", f"NED_MANAGED_GENERATION={generation}", "--env", f"NED_HUB_TOKEN_FILE={HUB_TOKEN}",
            "--env", f"NED_HUB_URL={HUB_ORIGIN}", "--env", f"NED_INSTANCE_NAME={HUB_NAME}",
            "--env", f"HERMES_WRITE_SAFE_ROOT={WRITE_SAFE_ROOTS}",
            "--volume", f"{HUB_VOLUME}:{HUB_MOUNT}:ro"]
    for origin, destination in zip(volumes, DATA, strict=True):
        args.extend(["--volume", f"{origin}:{destination}"])
    docker(*args, *workload, image)


def copy_volumes(old, image, generation, suffix):
    volumes = []
    for index, destination in enumerate(DATA):
        source = next((item["Name"] for item in old["Mounts"]
                       if item["Type"] == "volume" and item["Destination"] == destination), None)
        if not source or not source.startswith("ned-local-mac-"):
            raise RuntimeError("Unexpected source data volume")
        target = f"{CONTAINER}-g{generation}-{suffix}-{index}"
        docker("volume", "create", "--label", f"{LABEL}={CONTAINER}", target)
        docker("run", "--rm", "--network", "none",
               "--mount", f"type=volume,source={source},target=/from,readonly",
               "--mount", f"type=volume,source={target},target=/to",
               "--entrypoint", "/bin/sh", image, "-ec", "cp -a /from/. /to/", timeout=1800)
        volumes.append(target)
    return volumes


def ready():
    for _ in range(60):
        current = inspect(CONTAINER)
        if (current and hub_configuration_matches(current) and write_policy_matches(current)
                and current["State"]["Health"]["Status"] == "healthy"):
            lines = docker("logs", "--since", current["State"]["StartedAt"], CONTAINER).splitlines()
            states = [line for line in lines if line.startswith("NED Hub: ")]
            if states and states[-1] == "NED Hub: online":
                return
        time.sleep(3)
    raise RuntimeError("Candidate did not become healthy and online on staging Hub")


def prune_rollbacks(current):
    """Under update.lock, after acceptance only. Never force-remove a resource."""
    labels = current["Config"]["Labels"]
    generation = int(labels[GENERATION])
    if (JOURNAL.exists() or not labels.get(INSTANCE) or labels.get(LABEL) != CONTAINER
            or not current["State"]["Running"] or current["State"]["Health"]["Status"] != "healthy"):
        return
    owner = f"label={LABEL}={CONTAINER}"
    # A successful update increments the generation exactly once. A failed
    # candidate can share that number, so keep its distinct suffix protected.
    volumes = docker("volume", "ls", "--filter", owner, "--format", "{{.Name}}").splitlines()
    groups = {}
    for name in volumes:
        match = re.fullmatch(rf"{CONTAINER}-g([1-9][0-9]*)-([a-f0-9]{{8}})-([012])", name)
        if match and int(match[1]) < generation - 3:
            groups.setdefault((int(match[1]), match[2]), {})[int(match[3])] = name
    for (number, _), group in sorted(groups.items()):
        if len(group) != len(DATA):
            continue
        names = [group[i] for i in range(len(DATA))]
        metadata = json.loads(docker("volume", "inspect", *names))
        if (sorted(v["Name"] for v in metadata) != sorted(names)
                or any((v.get("Labels") or {}).get(LABEL) != CONTAINER
                       or v["Driver"] != "local" or v.get("Options") for v in metadata)):
            continue
        users = set()
        for name in names:
            users.update(docker("container", "ls", "-a", "--filter", f"volume={name}",
                                "--format", "{{.Names}}").splitlines())
        if users:
            if len(users) != 1:
                continue
            old = users.pop()
            if not re.fullmatch(rf"{CONTAINER}-old-g{number}-[a-f0-9]{{8}}", old):
                continue
            candidate = inspect(old)
            if not candidate or candidate["State"]["Status"] != "exited":
                continue
            tags = candidate["Config"]["Labels"]
            mounts = {m["Destination"]: m.get("Name") for m in candidate["Mounts"]}
            if (tags.get(INSTANCE) != labels[INSTANCE] or tags.get(GENERATION) != str(number)
                    or [mounts.get(path) for path in DATA] != names):
                continue
            docker("container", "rm", candidate["Id"])
        docker("volume", "rm", *names, timeout=300)
        print(f"Removed expired rollback generation {number}")


def cleanup_after_promotion():
    # Cleanup failures cannot turn a successful promotion into a rollback.
    try:
        prune_rollbacks(inspect(CONTAINER))
    except (RuntimeError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        print("Rollback cleanup incomplete. Review retained generations before the next update.")


def update(repo):
    settle()
    current = inspect(CONTAINER)
    if not current or not current["State"]["Running"]:
        return print("Deferred: the owned container is stopped or absent")
    labels = current["Config"]["Labels"]
    revision = verified_revision(repo)
    if not revision:
        return print("Deferred: current main still needs successful CI")
    if revision == labels[REVISION] and hub_configuration_matches(current) and write_policy_matches(current):
        return print("Unchanged: " + revision)
    if not labels.get(INSTANCE) or not labels.get(GENERATION):
        return print("Deferred: the running container predates local maintenance")
    workload = workload_options(current)
    generation = int(labels[GENERATION])
    image = current["Image"] if revision == labels[REVISION] else build(repo, revision)
    verify_hub_account(image)
    if verified_revision(repo) != revision:
        return print("Deferred: main changed during the build")
    request = {"requestId": str(uuid.uuid4()), "instanceId": labels[INSTANCE], "generation": generation,
               "targetImage": "ned-local-build@" + image}
    status = lease(CONTAINER, "prepare", request)
    if not status.get("ready"):
        return print("Deferred: " + status["reason"])
    suffix = request["requestId"][:8]
    previous = f"{CONTAINER}-old-g{generation}-{suffix}"
    save({"old": current["Id"], "previous": previous, "revision": revision, "lease": request})
    try:
        if not lease(CONTAINER, "commit", request).get("ready"):
            raise RuntimeError("Activity invalidated the prepared lease")
        docker("stop", "--time", "30", CONTAINER, timeout=45)
        volumes = copy_volumes(current, image, generation + 1, suffix)
        docker("rename", CONTAINER, previous)
        run(revision, image, labels[INSTANCE], generation + 1, volumes, workload)
        ready()
        if workload_options(inspect(CONTAINER)) != workload:
            raise RuntimeError("AWS workload binding changed during promotion")
        lease(CONTAINER, "status", {**request, "generation": generation + 1})
        journal_done()
        print("Promoted " + revision + "; rollback container retained: " + previous)
    except BaseException:
        settle()
        raise
    cleanup_after_promotion()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True)
    args = parser.parse_args()
    os.umask(0o077)
    with (ROOT / "update.lock").open("w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        update(args.repo)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, ValueError, subprocess.SubprocessError) as error:
        # Docker/Git errors can contain private runtime context in their stderr.
        if isinstance(error, subprocess.CalledProcessError):
            print("Update blocked at " + str(error.cmd[0]) + " (exit " + str(error.returncode) + ")")
        else:
            print("Update blocked: " + str(error))
        raise SystemExit(1) from None
