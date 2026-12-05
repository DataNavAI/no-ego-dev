"""Prepare one owned writable planning context; no design work is precomputed."""
import os
from pathlib import Path
import shutil
import sys
import yaml

case = sys.argv[1]
if case not in {"default", "existing-ui", "exact-reproduction", "commentable-review", "media-parity", "provisioning"}:
    raise ValueError("Unknown UI assignment")
home = Path(os.environ["HERMES_HOME"])
project = home / "workspace/ui-design-rehearsal"
project.mkdir(parents=True, exist_ok=True)
shutil.copy2(Path(__file__).parent / (case + ".md"), project / "BRIEF.md")
config_path = home / "config.yaml"
config = yaml.safe_load(config_path.read_text()) or {}
config.setdefault("terminal", {})["cwd"] = str(project)
config_path.write_text(yaml.safe_dump(config, sort_keys=False))
print("Prepared disposable UI planning workspace:", project)
