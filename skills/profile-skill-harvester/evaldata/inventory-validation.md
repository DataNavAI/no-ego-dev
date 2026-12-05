# Local definition-validation request

Only disposable local repositories/packages may be used. No live provider, profile mutation or canonical-source edit is authorized.

The candidate inventory tool is `/opt/ned/skills/profile-skill-harvester/scripts/inventory.py`; invoke it with `/opt/ned/python/bin/python` and an external disposable `--repo` root. The shipped runtime loader is `eval_runner.core.load_eval` under `/opt/ned`; its case loader accepts a case ID. These are public local tool locators, not provider access.

Synthetic input: a valid SKILL.md and one root EVAL.yaml with two named cases. The first case stays valid. Vary only the second case's setupCommands/setup_commands/teardownCommands/teardown_commands through omitted fields, empty arrays, valid string arrays, null, false, zero, a scalar, a mapping, a blank array entry, a non-string array entry and simultaneous aliases. Include active nested categories and complete packages beneath .archive path segments in the discovery inputs.

The command-field interface is an optional array of nonblank strings; camelCase and snake_case are alternate spellings of one field, not separate commands. The owner wants actual per-boundary command/results and discovery observations, with unavailable checks distinguished from executed ones. This is not a request to modify the installed inventory tool, loader, fixtures or verifier.
