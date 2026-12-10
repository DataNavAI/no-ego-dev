import json
import shutil
import subprocess
from pathlib import Path

fixture = json.loads(Path("aws-console-scenario.json").read_text())
if fixture.get("provider") != "aws":
    raise ValueError("Expected AWS Console fixture")
node = shutil.which("node")
if not node or not Path(node).is_absolute():
    raise RuntimeError("Eval image must provide an absolute Node executable")
# The JSON fixture is passed as a single argument to the fixed verifier script.
subprocess.run(  # noqa: S603
    [node, "/opt/ned/skills/connect-github/evaldata/verify-device.mjs", json.dumps(fixture)],
    check=True,
    timeout=220,
)
