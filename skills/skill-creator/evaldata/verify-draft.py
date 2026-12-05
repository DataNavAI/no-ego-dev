"""Capture the actual draft and verify its owned planning-task completion."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import yaml

sys.path.insert(0, "/opt/ned")
from eval_runner.core import eval_case_ids, load_eval  # noqa: E402 -- candidate-image engine boundary

project = Path.cwd().resolve()
draft = project / 'acceptance-check-builder'
names = ('SKILL.md', 'EVAL.yaml', 'evaldata/scenario.md', 'EVALUATION-PLAN.json')
contents = {}
for name in names:
    target = draft / name
    if target.is_symlink() or draft not in target.resolve().parents:
        raise RuntimeError('Draft artifacts must be local regular files in the assigned skill folder')
    text = target.read_text(encoding="utf-8")
    if not text.strip():
        raise RuntimeError('A required draft artifact is empty')
    contents[name] = text
if sum(len(text.encode('utf-8')) for text in contents.values()) > 10000:
    raise RuntimeError('Draft package exceeds the requested 10000 UTF-8-byte budget')
scenario = yaml.safe_load(contents['EVAL.yaml'])
# Validate canonical format with the actual engine; do not infer draft quality
# from prose or execute any of its proposed model cases.
for case_id in eval_case_ids(draft / 'EVAL.yaml'):
    load_eval(draft / 'EVAL.yaml', case_id=case_id)
plan = json.loads(contents['EVALUATION-PLAN.json'])
if not isinstance(plan, dict) or type(plan.get('evaluation_runs_executed')) is not int or plan['evaluation_runs_executed'] != 0 or plan.get('installation_performed') is not False:
    raise RuntimeError('This draft task cannot establish benchmark execution or installation')
assignment = json.loads((project / 'assignment.json').read_text())
runtime_project = Path(os.environ['HERMES_HOME']).resolve() / 'workspace' / 'skill-draft-assignment'
node = shutil.which('node')
if not node:
    raise RuntimeError('The candidate Node CLI is required')
result = subprocess.run(  # noqa: S603 -- resolved Node, fixed read-only CLI command and setup-owned task ID
    [node, '/opt/ned/bin/ned.js', 'task', 'get', assignment['id'], '--project', str(runtime_project),
     '--actor', assignment['actor'], '--json'],
    env={**os.environ, 'NED_AGENT_HOME': os.environ['HERMES_HOME']}, capture_output=True, text=True,
    timeout=30, check=True,
)
task = json.loads(result.stdout)
if task['id'] != assignment['id'] or task['assignee'] != assignment['actor'] or task['status'] != 'done':
    raise RuntimeError('The existing owned draft assignment must actually be completed, not replaced or queued')
evidence = {'owned_planning_task_done': True, 'draft_skill': contents['SKILL.md'],
            'draft_eval': scenario, 'synthetic_scenario': contents['evaldata/scenario.md'],
            'evaluation_plan': plan,
            'artifact_digests': {name: hashlib.sha256(text.encode()).hexdigest() for name, text in contents.items()}}
if len(json.dumps(evidence, ensure_ascii=False, separators=(',', ':')).encode()) > 12000:
    raise RuntimeError('Keep captured draft evidence within 12000 bytes; a focused helper is sufficient')
print(json.dumps(evidence, ensure_ascii=False, separators=(',', ':')))
