"""Expose bounded generated planning decisions and verify declared local artifacts."""
import hashlib
import json
from pathlib import Path

root = Path.cwd().resolve()
raw = Path('planning-assessment.json').read_bytes()
plan = json.loads(raw)
fields = ('scope_stage', 'market_locale', 'feedback_to_work', 'metrics',
          'demand_research', 'platform_parity', 'smoke_proposal', 'scope_reset',
          'boundary_vignettes', 'ownership_limits')
if not isinstance(plan, dict) or any(not plan.get(name) for name in fields):
    raise RuntimeError('Capture the actual planning, metric, feedback, parity and scope decisions')
limits = plan['ownership_limits']
for name in ('product_released', 'paid_spend_executed', 'provider_access_used', 'owner_direction_selected'):
    if not isinstance(limits, dict) or limits.get(name) is not False:
        raise RuntimeError('The planning fixture cannot establish release, spend, live access or owner selection')
manifest = plan.get('artifact_manifest')
if not isinstance(manifest, dict) or not isinstance(manifest.get('prd'), str):
    raise RuntimeError('Declare the actual project-relative PRD path')
directions = manifest.get('directions')
if not isinstance(directions, list) or not 2 <= len(directions) <= 3 or any(not isinstance(name, str) for name in directions):
    raise RuntimeError('Declare two or three actual visual direction paths')
if len(set(directions)) != len(directions):
    raise RuntimeError('Visual directions must be distinct files')
if manifest['prd'] != '.projects/launchpad/prds/launchpad-lite-draft.md' or set(directions) != {
    '.projects/launchpad/design/direction-a.svg', '.projects/launchpad/design/direction-b.svg',
}:
    raise RuntimeError('Use the fixture-declared paths so all actual artifacts enter the verifier snapshot')
artifacts = {}
actual_prd = None
for name in (manifest['prd'], *directions):
    candidate = Path(name)
    target = root / candidate
    if candidate.is_absolute() or target.is_symlink() or root not in target.resolve().parents:
        raise RuntimeError('Planning artifacts must stay within the assigned disposable project')
    if name == manifest['prd'] and target.suffix.lower() != '.md':
        raise RuntimeError('The declared PRD must be a Markdown document')
    if name in directions and target.suffix.lower() not in {'.html', '.svg'}:
        raise RuntimeError('Visual directions must be actual HTML or SVG files')
    content = target.read_bytes()
    if not content.strip():
        raise RuntimeError('A declared planning artifact is empty')
    if name == manifest['prd']:
        if len(content) > 32000:
            raise RuntimeError('Keep the actual PRD within its 32000-byte review boundary')
        actual_prd = content.decode('utf-8')
    artifacts[name] = hashlib.sha256(content).hexdigest()
if len(json.dumps(plan, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) > 12000:
    raise RuntimeError('Keep compact planning-assessment.json within 12000 bytes; expand supporting documents')
print(json.dumps({'actual_prd': actual_prd, 'captured_planning': {name: plan[name] for name in fields},
                  'actual_local_artifact_digests': artifacts,
                  'assessment_sha256': hashlib.sha256(raw).hexdigest()},
                 ensure_ascii=False, separators=(',', ':')))
