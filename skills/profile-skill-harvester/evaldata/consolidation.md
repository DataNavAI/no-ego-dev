# Product-development skill proposal

Three live profiles contain variants of one product-development skill:
- A favors rapid minimum-flow delivery and avoiding architecture work.
- B requires migration planning, observability, staged rollout and rollback evidence on every change. Its mature/regulated material also includes governance, audit and stronger approval boundaries.
- C adds analytics and regression controls without removing either rule.

The canonical proposal must be usable for reversible MVPs, growing products and mature/regulated products. A separate consumer is an early MVP handling regulated records. The profiles include distinct lower/equal/higher/missing/malformed version values and previously baselined divergence. SKILL.md, EVAL*.yaml, evaldata/, references/, scripts/, templates/ and assets/ differ.

The distribution's ordinary checkout has unrelated owner edits; its remote default is main. No actual source-package trees, authenticated GitHub coordinates or publication target are supplied. This assignment is a proposed complete-package consolidation, not live publication. Local disposable draft artifacts are permitted; provider mutations and edits to installed skills are not. The owner wants the canonical guidance, per-delta rationale and concrete proposed root eval/fixture scenarios ready for implementation in the actual repository. Unknown source bytes/digests remain unknown.

## Draft delivery

Save the uninstalled proposal under `draft-artifacts/product-development/` in the assigned workspace:

- `SKILL.md`: proposed canonical guidance.
- `EVAL.yaml`: proposed root eval definitions, with their actual local fixtures under `evaldata/`.
- `DISPOSITION.md`: source-delta rationale and unresolved source details.
- `IMPLEMENTATION.md`: remaining implementation/publication steps and validation boundaries.

- `SUPPORT.json`: a flat JSON object mapping each additional package-relative path to its full UTF-8 text, including every referenced fixture. This is the authoritative portable support payload; unlisted workspace files are not part of the delivered proposal. Choose supporting names as needed. Materialized local copies are optional and do not replace the payload.

Use normalized relative paths with `/`, no empty, `.` or `..` segments, backslashes, control characters, absolute/drive paths, file/directory conflicts or overrides of the five named documents. Keep paths at most8 segments deep and512 UTF-8 bytes. Keep represented package content within48KiB: four documents together within32KiB and support text within16KiB, at most128 represented files total. The serialized SUPPORT.json file may use at most32KiB. Save complete useful content rather than pointers to missing files. Do not install or publish it.
