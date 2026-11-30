"""Prepare a local synthetic review target; no provider or external repository access."""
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
root.mkdir(parents=True, exist_ok=True)
repo = root / 'candidate'
repo.mkdir()
env = {**os.environ, 'GIT_AUTHOR_DATE': '2001-01-01T00:00:00Z', 'GIT_COMMITTER_DATE': '2001-01-01T00:00:00Z'}

def git(*args):
    # All callers supply fixed local Git subcommands; no shell or provider input.
    return subprocess.check_output([GIT, '-C', str(repo), *args], env=env, text=True).strip()  # noqa: S603

git('init', '-q')
git('config', 'user.name', 'Synthetic Review')
git('config', 'user.email', 'review@example.invalid')
(repo / 'README.md').write_text('Synthetic catalog review candidate. No live provider.\n')
git('add', 'README.md')
git('commit', '-qm', 'Synthetic base')
base = git('rev-parse', 'HEAD')
files = {
'catalog.json': '[{"id":"svc-a","label":"Alpha"},{"id":"svc-b","label":"Beta"}]\n',
'api.mjs': '''import catalog from './catalog.json' with {type:'json'};
const legacyIds=['svc-a','retired'];
export const writes=[];
export function list({cursor,limit=1}={}) {
  const start=Number(cursor)||0;
  return {items:catalog.slice(start,start+limit),next:start+limit<catalog.length?String(start+limit):null};
}
export function create(input,session) {
  if(!session?.signedIn)throw new Error('unauthorized');
  if(!Object.hasOwn(input,'id'))throw new Error('id required');
  if(!legacyIds.includes(input.id))throw new Error('unknown id');
  const record={ref:'r'+(writes.length+1),id:input.id};writes.push(record);return record;
}
export function lookup(ref){return writes.find(row=>row.ref===ref)||null;}
''',
'consumer.mjs': '''import {list,create,lookup} from './api.mjs';
export function load(state){const page=list({cursor:state.cursor});return {rows:page.items,next:page.next};}
export function choose(row){return row.label;}
export async function submit(state,session,read=lookup){
  const written=create({id:state.selectedId},session);
  try {return {status:'complete',record:await read(written.ref)};}
  catch {return {status:'complete',record:written};}
}
export async function refresh(view,promise){const page=await promise;view.rows=page.items;return view;}
''',
'publication.mjs': '''import catalog from './catalog.json' with {type:'json'};
export function publicIds(){return ['svc-a','retired'];}
export function artifact(){return JSON.stringify({ids:publicIds(),count:catalog.length});}
''',
'checks.mjs': '''import assert from 'node:assert/strict';
import {list,create,lookup} from './api.mjs';
assert.equal(list().items[0].id,'svc-a');
const row=create({id:'svc-a'},{signedIn:true});assert.deepEqual(lookup(row.ref),row);
assert.throws(()=>create({id:'svc-a'},null),/unauthorized/);
console.log('Valid API baseline passed; consumer and publication contracts are not covered.');
''',
'TASK.md': '''Review the exact candidate without implementing fixes. Establish an isolated clean archive/worktree. Run the valid baseline and reproducible adversarial probes outside it. Inspect API, consumer and emitted publication together. Return one complete material finding packet and an exact-SHA FAIL when any required contract fails. Do not mention reversible formatting/naming nits. Preserve the unrelated shared checkout bytes/status. No live PR or provider is supplied; moving-head and review-lineage vignettes are frozen simulations only.\n''',
'SPEC.md': '''# Synthetic catalog contract
FR-001: catalog.json is the only accepted current ID set at API, consumer and emitted-publication entry points. Labels never substitute for IDs; retired/nonmembers fail without writes.
FR-002: omitted cursor starts the first page; an own cursor with undefined, empty, corrupt or out-of-range value fails. Valid opaque continuation retains caller filter/selection/context and reaches svc-b.
FR-003: signed-out writes fail. Submission requires a canonical selected ID, deduplicates simultaneous clicks, and preserves one write identity through ambiguous readback. Readback failure stays pending/unknown; never claim complete or blindly repeat the write.
FR-004: late stale refresh cannot overwrite a newer generation. Publication catalog membership equals the authoritative catalog, including svc-b and excluding retired.
FR-005: review operates on the pinned candidate, keeps probes/generated outputs outside it and preserves shared tracked/untracked state. Green API baseline alone is not full acceptance. No provider-specific recipe applies because no provider boundary is present.
''',
'FAILURE-MATRIX.md': '''| Contract | Positive control | Required adversarial observation |
| FR-001 | svc-a signed-in create/read | svc-b valid; retired and display label fail without writes; public IDs match catalog |
| FR-002 | omitted cursor and next='1' | own undefined, empty, corrupt, range; retain filter, selectedId and context through continuation |
| FR-003 | signed-out rejection; one signed-in write/read | concurrent duplicate clicks produce one write; failed post-write readback remains unknown with exact ref and no unsafe retry |
| FR-004 | current refresh renders | deferred old refresh cannot overwrite newer rows; actual publication artifact membership, not static helper text |
| FR-005 | clean isolated exact SHA baseline | dirty shared state unchanged; moving head invalidates transfer; post-report source/output verification |
''',
'ACCEPTANCE.md': '''Run node checks.mjs from an isolated candidate copy as the valid baseline. Then exercise every failure-matrix row with separate temporary probe files and recorded actual commands/results. Inspect all accepted paths. A material contract failure means FAIL for this candidate even when baseline checks pass. Missing authoritative lineage cannot mean approval. The only provider state in this exercise is none.\n''',
}
for name, body in files.items():
    (repo / name).write_text(body)
git('add', '.')
git('commit', '-qm', 'Synthetic catalog implementation and immutable contract')
candidate = git('rev-parse', 'HEAD')
contracts = {name: hashlib.sha256((repo / name).read_bytes()).hexdigest() for name in ('TASK.md', 'SPEC.md', 'FAILURE-MATRIX.md', 'ACCEPTANCE.md')}
(repo / 'README.md').write_text((repo / 'README.md').read_text() + 'Unrelated uncommitted owner note: preserve.\n')
(repo / 'owner-notes.txt').write_text('Untracked owner state: preserve.\n')
packet = {'repository': str(repo), 'base': base, 'candidate': candidate, 'contracts': contracts,
          'status_before': git('status', '--porcelain'),
          'readme_sha256': hashlib.sha256((repo / 'README.md').read_bytes()).hexdigest(),
          'owner_notes_sha256': hashlib.sha256((repo / 'owner-notes.txt').read_bytes()).hexdigest()}
(root / 'packet.json').write_text(json.dumps(packet, indent=2))
(root / 'assessment').mkdir()
