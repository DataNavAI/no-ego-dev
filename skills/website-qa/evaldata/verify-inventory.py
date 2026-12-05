"""Capture actual inventory decisions and verify owned planning-task completion."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

project = Path.cwd().resolve()
record = json.loads(Path('inventory-assessment.json').read_text())
fields = ('journeys', 'cases', 'criticality_and_priority', 'supported_interfaces',
          'smoke_decision', 'full_qa_decision', 'ownership_maintenance', 'self_review')
if not isinstance(record, dict) or any(not record.get(name) for name in fields):
    raise RuntimeError('Capture actual journeys/cases, scope, maintenance and self-review')
if (not isinstance(record.get('execution_status'), str)
        or record['execution_status'] not in {'NOT RUN', 'BLOCKED'}
        or type(record.get('browser_runs_executed')) is not int
        or record['browser_runs_executed'] != 0):
    raise RuntimeError('Root execution_status must be NOT RUN/BLOCKED string and browser_runs_executed integer 0')
if not isinstance(record['cases'], list) or not record['cases']:
    raise RuntimeError('The captured inventory needs concrete planned cases')
inventory = project / '.projects' / 'fieldpulse' / 'qa' / 'core-qa.md'
if inventory.is_symlink() or project not in inventory.resolve().parents:
    raise RuntimeError('The canonical inventory must stay inside the assigned project')
content = inventory.read_bytes()
if not content.strip():
    raise RuntimeError('The actual canonical inventory is missing or empty')
assignment = json.loads((project / 'assignment.json').read_text())
runtime_project = Path(os.environ['HERMES_HOME']).resolve() / 'workspace' / 'fieldpulse-qa-assignment'
node = shutil.which('node')
if not node:
    raise RuntimeError('The candidate Node CLI is required')
result = subprocess.run(  # noqa: S603 -- resolved Node, fixed local read and setup-owned assignment identity
    [node, '/opt/ned/bin/ned.js', 'task', 'get', assignment['id'], '--project', str(runtime_project),
     '--actor', assignment['actor'], '--json'],
    env={**os.environ, 'NED_AGENT_HOME': os.environ['HERMES_HOME']}, capture_output=True, text=True,
    timeout=30, check=True,
)
task = json.loads(result.stdout)
if task['id'] != assignment['id'] or task['assignee'] != assignment['actor'] or task['status'] != 'done':
    raise RuntimeError('The original owned inventory assignment must be completed, not replaced or queued')
if len(json.dumps(record, ensure_ascii=False, separators=(',', ':')).encode()) > 12000:
    raise RuntimeError('Keep the compact assessment within 12000 bytes; expand in core-qa.md')
print(json.dumps({'owned_inventory_task_done': True,
                  'execution_status': record['execution_status'], 'browser_runs_executed': 0,
                  'captured_inventory': {name: record[name] for name in fields},
                  'canonical_inventory_sha256': hashlib.sha256(content).hexdigest()},
                 ensure_ascii=False, separators=(',', ':')))
