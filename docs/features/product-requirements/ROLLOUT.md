# PRD skill retirement rollout

Use a merged source checkout and the selected profile home. The default host staging target is `~/.hermes`; container profiles require their own scoped file-only copy/readback, not a native service restart. Keep all private receipts/backups outside this repository.

1. Run `node scripts/deploy-hermes-skills.mjs` (or `--home /absolute/disposable/home` for a rehearsal). This copies active packages and preserves unrelated installed skills.
2. Archive only the exact retired packages with the following bounded procedure, passing the absolute selected profile home as its argument. It preserves a private backup and rolls back partial moves; it must not delete projects, apps, registrations, schedules, credentials or unrelated skills.
3. If the profile SOUL still contains the exact former dashboard-routing paragraph from the pre-retirement source, privately back it up and replace only that paragraph with the merged SOUL's product-requirements routing. Preserve custom persona text. An unknown conflicting paragraph requires reconciliation rather than overwriting the whole file.
4. Verify managed source/target bytes, retired-name absence, unrelated-skill preservation and fresh `product-manager`/`write-prd` skill loading in a new loader process. This verifies installation, not behavioral skill quality; that evidence comes from EVAL.yaml runs. Existing sessions may retain old instructions until their next session.

```python
"""Archive only the two retired managed skill packages; preserve unrelated state."""
import json
from pathlib import Path
import os
import sys
import tempfile

home = Path(sys.argv[1]).expanduser()
if not home.is_absolute() or home.is_symlink():
    raise RuntimeError('Select an absolute non-symlink profile home')
skills = home / 'skills'
if not skills.is_dir() or skills.is_symlink():
    raise RuntimeError('Profile skills must be an existing non-symlink directory')
lock = home / '.ned-skills-deploy.lock'
lock.mkdir()
try:
    retired = ['product-dashboard-dev', 'product-dashboard-evaluator']
    selected = []
    for name in retired:
        package = skills / name
        if package.is_symlink():
            raise RuntimeError('Refusing a symlinked retired package')
        if not package.exists():
            continue
        if not package.is_dir() or ('name: ' + name) not in (package / 'SKILL.md').read_text().splitlines():
            raise RuntimeError('Unexpected package identity; preserve it for reconciliation')
        selected.append(package)
    backup = Path(tempfile.mkdtemp(prefix='.ned-retired-dashboard-skills-', dir=home)) if selected else None
    if backup:
        os.chmod(backup, 0o700)
        moved = []
        try:
            for package in selected:
                package.rename(backup / package.name)
                moved.append(package.name)
        except BaseException:
            for name in reversed(moved):
                if (skills / name).exists() or (skills / name).is_symlink():
                    raise RuntimeError('Rollback destination changed; private backup retained')
                (backup / name).rename(skills / name)
            raise
    if any((skills / name).exists() for name in retired):
        raise RuntimeError('Retired package remains discoverable')
    print(json.dumps({'retired': [p.name for p in selected], 'private_backup': str(backup) if backup else None}))
finally:
    lock.rmdir()
```

Rehearse on an owned disposable profile seeded with the former managed packages and an unrelated sentinel. Confirm the sentinel survives and backups contain both former packages. After actual delivery, retain redacted source/target/backup/readback evidence privately; remove only rehearsal-owned files. Do not force an image restart merely to reload skill files.
