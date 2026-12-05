"""Create a disposable per-case report directory; no provider actions."""
import os
from pathlib import Path
import sys
case = sys.argv[1]
if case not in {"main", "source-evidence-audit", "community-validation", "seo-wedge-validation"}:
    raise SystemExit("Unknown case")
(Path(os.environ["HERMES_HOME"]) / "workspace/pet-opportunities" / case).mkdir(parents=True, exist_ok=True)
