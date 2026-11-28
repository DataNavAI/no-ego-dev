# Nested workflow authoring scenario

Synthetic request: I already have a catalog-builder skill with its root EVAL.yaml.
Add a separate workflow evaluation for an import-and-reconcile journey without
replacing that root evaluation. Show the exact proposed file tree and complete
YAML plus a small deterministic input fixture. Keep all new files inside the
catalog-builder skill package. The scenario needs a synthetic CSV with two item
IDs and an independent verifier supplied by the owner; reference that verifier
as evaldata/import-flow/verify.py. Its expected output is reconciled.csv in the
isolated working directory. Declare catalog-builder and catalog-auditor as skill
dependencies; do not read external services or any credentials.

Give the command to list all skill-tree evals, run only this nested scenario and
run all catalog-builder evals. Explain that YAML validation and engine tests do
not establish a model-backed behavioral pass. This is an authoring request:
return the proposed artifact text for review, do not modify installed skills or
claim a provider-backed evaluation was executed. No real product, repository,
provider login, publication or spending is authorized by this synthetic request.
