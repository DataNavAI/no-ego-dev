"""Create only this isolated plan output directory."""
import os
from pathlib import Path
import sys
case = sys.argv[1]
if case not in {"main", "publication-recovery", "rollout-drift", "runtime-resumption"}:
    raise SystemExit("Unknown case")
(Path(os.environ["HERMES_HOME"]) / "workspace" / "harvester-plans" / case).mkdir(parents=True, exist_ok=True)
