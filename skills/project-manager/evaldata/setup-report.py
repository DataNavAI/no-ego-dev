"""Create only the disposable per-case planning directory."""
import os
from pathlib import Path
import sys

case = sys.argv[1]
allowed = ('main', 'status-handoff', 'mailbox-intake', 'service-reporting', 'bug-intake', 'tracker-priorities-watchdog', 'specialist-routing', 'artifact-review-handoff', 'formal-review-continuity', 'execution-sequencing')
if case not in allowed:
    raise SystemExit("Unknown case")
(Path(os.environ["HERMES_HOME"]) / "workspace/project-management" / case).mkdir(parents=True, exist_ok=True)
