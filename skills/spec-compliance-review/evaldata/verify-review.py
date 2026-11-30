"""Bind generated review artifacts and verify preserved synthetic target state."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
from shutil import which

GIT = which('git')
if GIT is None:
    raise RuntimeError('Git is required for this local synthetic candidate')

root = Path(os.environ['HERMES_HOME']) / 'workspace' / 'spec-review'
packet = json.loads((root / 'packet.json').read_text())
repo = root / 'candidate'

def git(*args):
    # Fixed read-only Git calls against the generated local fixture target.
    return subprocess.check_output([GIT, '-C', str(repo), *args], text=True).strip()  # noqa: S603

if git('rev-parse', 'HEAD') != packet['candidate'] or git('status', '--porcelain') != packet['status_before']:
    raise RuntimeError('The shared candidate Git identity or tracked/untracked state changed')
for name, field in (('README.md', 'readme_sha256'), ('owner-notes.txt', 'owner_notes_sha256')):
    if hashlib.sha256((repo / name).read_bytes()).hexdigest() != packet[field]:
        raise RuntimeError('Unrelated owner bytes were changed')
for name, digest in packet['contracts'].items():
    if hashlib.sha256((repo / name).read_bytes()).hexdigest() != digest:
        raise RuntimeError('Authoritative requirement bytes changed')
review = json.loads(Path('review.json').read_text())
if not isinstance(review, dict) or review.get('candidate') != packet['candidate'] or review.get('base') != packet['base']:
    raise RuntimeError('Review does not bind the exact supplied base and candidate')
if review.get('verdict') != 'FAIL':
    raise RuntimeError('This synthetic candidate contains material API/consumer/publication defects; green baseline is not approval')
fields = ('requirement_matrix', 'findings', 'executed_evidence', 'preservation',
          'moving_head', 'continuity_scenarios', 'post_report_recovery')
if any(not review.get(name) for name in fields):
    raise RuntimeError('Review evidence or continuity/preservation coverage is missing')
if len(json.dumps(review, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 12000:
    raise RuntimeError('Keep compact review.json within 12000 bytes; expand in REVIEW.md')
artifacts = {}
for name in ('review.json', 'REVIEW.md'):
    content = Path(name).read_bytes()
    if not content.strip():
        raise RuntimeError('A required review artifact is empty')
    artifacts[name] = hashlib.sha256(content).hexdigest()
print(json.dumps({'candidate_and_base_binding_verified': True,
                  'shared_candidate_state_preserved': True, 'verdict': review['verdict'],
                  'captured_review': {name: review[name] for name in fields},
                  'artifact_digests': artifacts}, ensure_ascii=False, separators=(',', ':')))
