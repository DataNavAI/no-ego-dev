# Publish the paired PRD skill names

Use a clean merged source containing `skills/write-prd-eval`, its matching Codex
discovery entry, and `write-prd` judge dependencies. Preserve historical evidence
under the name/hash that actually ran. Issue #393 supersedes the proposed
`prd-eval` spelling in #295, not that issue's broader PRD-type work.

1. Verify the renamed reviewer EVAL and a writer case with the renamed judge in a
   disposable image containing the candidate canonical skill inventory. A base
   image with an extra legacy evaluator must not influence skill selection.
2. Use the maintained Docker updater when the installed evaluation engine needs
   the newly named canonical `/opt/ned/skills` dependency. Require the owned
   instance's verified merged revision, health and configured Hub connectivity.
   Preserve active work, persistent volumes and rollback state.
3. Run `node scripts/deploy-hermes-skills.mjs` for the default staging home. For
   the owned Docker profile, use the same publisher with the changed canonical
   packages from the merged source. Keep private backups; never start a native
   COM service or replace credentials, sessions, memory or project data.
4. Identify legacy `prd-reviewer` / `prd-eval` profile packages by complete regular
   file manifests matching known committed source or the exact preserved NED
   source that installed them. Treat unknown/custom contents or symlinks as a
   reason to stop the retirement and report it, not permission to prune them.
5. Under the publisher's `.ned-skills-deploy.lock`, move only those identified
   legacy directories to a unique private backup outside `skills/`. Validate all
   candidates before moving any. On partial failure restore task-owned moves.
   A held lock must leave everything untouched. The original uncommitted source
   checkout remains unchanged; this step retires installed aliases only.
6. In fresh processes, verify `skills_list` and `skill_view('write-prd-eval')`,
   canonical source/target equality, and absence of the superseded managed aliases.
   Parse all four writer case definitions and verify the new named judge and its
   digest. File/discovery checks establish delivery, not skill quality.

Record only redacted aggregate evidence on #393. Keep manifests, raw reports,
backup paths and runtime receipts outside Git. Do not turn earlier runs under
`prd-reviewer` into claimed runs under the new name.
