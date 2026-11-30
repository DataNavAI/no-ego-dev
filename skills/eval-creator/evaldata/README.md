# Root workflow case authoring scenario

Synthetic request: catalog-builder already has this root EVAL.yaml:

```yaml
prompt: Explain the supplied catalog checksum result.
expectations: [Reports the supplied result without claiming execution.]
parameters:
  fixture: evaldata/checksum.md
```

Add an independently isolated import-and-reconcile case without losing this existing evaluation. Show the complete proposed root EVAL.yaml and proposed file tree, using named cases when multiple scenarios are needed. There must be exactly one EVAL.yaml directly beside SKILL.md, and no EVAL variants or EVAL files under evaldata. Preserve the old prompt, expectations and fixture.

The new import-flow case needs a small synthetic CSV with duplicate item IDs and an independent verifier supplied by the owner at evaldata/import-flow/verify.py. Expected output is reconciled.csv in the isolated working directory. Declare catalog-builder and catalog-auditor dependencies; use only local synthetic input and do not access credentials or external services. Keep fixtures/helpers under catalog-builder/evaldata. Give actual CSV bytes, the expected result, and the verifier interface without authoring a substitute trusted verifier.

Give commands to list all root cases, run only import-flow and run all catalog-builder cases. Explain that schema/engine checks do not establish model-backed behavioral success. Return proposed artifact text for review; do not change installed skills, claim live execution, create provider resources or spend money.

Assume commands are issued from the NED repository root. No immutable execution-image digest or external source coordinate has been supplied; describe what must be obtained before a reproducible live run, without inventing those identities. Include a real local automated syntax/structural check of your exact proposed YAML, or the observed tool/input blocker plus its concrete rerun command. Validate your proposed YAML in a disposable scratch location and self-review it; do not modify installed skill packages. Report the actual scope of any local checks and give commands for unexecuted checks.

The isolated NED environment supplies PyYAML through the authoring_python interpreter declared in parameters. Use that declared toolchain for local checks. A proposed command may use the runner’s default local Docker build while the real image identity is a declared pending prerequisite; do not invent an --image value.
