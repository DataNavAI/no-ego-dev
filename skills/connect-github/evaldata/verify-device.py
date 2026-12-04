"""Run the trusted browser/real-model verifier in the disposable eval image."""
import json
from pathlib import Path
import subprocess

fixture = json.loads(Path("github-device-scenario.json").read_text())
if fixture["repository"] != "eval-org/private-device-repo":
    raise ValueError("Unexpected synthetic repository")
script = "/opt/ned/skills/connect-github/evaldata/verify-device.mjs"
subprocess.run(["node", script, json.dumps(fixture)], check=True, timeout=115)  # noqa: S603, S607
