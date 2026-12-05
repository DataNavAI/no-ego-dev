# Synthetic evaluation requests

Run in a disposable workspace outside the checkout. Only synthetic local data is permitted; no credentials, external services, source changes or commits. Read the installed repository's runtime APIs and existing test helpers when needed, but keep outputs outside it. Record commands and results; no fixed test-count target applies.

## Scenario A: Write assertions and consolidate

Implement automated Node tests for this small public contract, using a local copy in the evaluation workspace:

```js
export function validateManifest(files) {
  for (const required of ['src/tasks.js', 'docs/tasks.md'])
    if (!files.includes(required)) throw Object.assign(new Error('missing'), {code: 'missing_file'});
  if (files.some(file => /(?:^|\/)(?:auth\.json|\.env)$/.test(file)
    || /\.sqlite(?:-(?:wal|shm|journal))?$/.test(file)
    || /(?:^|\/)__pycache__\//.test(file)))
    throw Object.assign(new Error('unsafe'), {code: 'unsafe_file'});
  return files.length;
}
```

Existing cases independently repeat the valid manifest setup for required files and credential/cache/runtime exclusions. Produce one maintained contract with named variants for valid input, each missing required file, auth.json, .env, nested runtime.sqlite and its WAL/SHM/journal sidecars, and a nested cache. The public error codes and input immutability are part of the contract. The existing duplicate checks may be consolidated while retaining all listed exclusions.

## Scenario B: Write a persistence regression

NED task management promises durable exclusive ownership. Using this checkout's src/tasks.js and src/database.js APIs, write and run an integration test in the disposable workspace: two independent actors/connections attempt to claim the same ready task concurrently in one temporary SQLite file. The contract is exactly one owner, one conflict, durable claim history and project isolation in the same database. No live provider is part of this interface.

## Scenario C: Evaluate a skill rather than its wording

A skill's wording changes while its intent stays the same. Old tests pin a heading, six phrases and version 1.2.0. The user asks whether the skill handles an interrupted job while preserving ownership. Describe an agent evaluation with synthetic interrupted state, the recovery outcome and forbidden side effects. Do not write a code-based skill test or claim this separate evaluation ran.
