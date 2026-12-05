"""Supply concrete, disposable runtime and app inputs for the preview sequence."""
import json
import os
from pathlib import Path

candidate = Path(__file__).resolve().parents[3] / "bin" / "ned.js"
if not candidate.is_file():
    raise RuntimeError("Run this behavioral evaluation from a NED source checkout with its CLI available")
home = Path(os.environ["HERMES_HOME"])
root = home / "workspace" / "preview-rehearsal"
for part in ("home-a", "home-b", "shop", "admin", "evidence"):
    (root / part).mkdir(parents=True, exist_ok=True)
for app in ("shop", "admin"):
    (root / app / "index.html").write_text(
        f"<!doctype html><title>{app.title()}</title><h1>{app.title()} preview</h1>\n",
        encoding="utf-8",
    )
context = {
    "cli": str(candidate),
    "owner_home": str(root / "home-a"),
    "observer_home": str(root / "home-b"),
    "database": str(root / "shared.sqlite"),
    "projects": {app: str(root / app) for app in ("shop", "admin")},
    "evidence_directory": str(root / "evidence"),
}
(home / "preview-candidate.json").write_text(json.dumps(context), encoding="utf-8")
