# No Ego Dev

## Development tests

Run `npm test` for small + medium verification, including real Hermes with stubbed
model responses. Staging/system acceptance and skill/workflow evals are explicit
`test:large` and `test:eval` commands. See [TESTING.md](TESTING.md) for setup,
the four buckets, focused commands and coverage limits.

## Local Docker image

From a Git checkout with Node22.13+/npm, Git, tar and a Linux Docker daemon:

```sh
npm run build:docker
# Optional host context:
npm run build:docker -- --context colima-eval --tag ned:dev
```

The command creates a local alias and versioned tag, stamps the Git SHA and UTC
build time, and marks uncommitted source `.dirty` instead of reporting `unknown`.
Use `--dry-run` to inspect the plan. See the [container runbook](docs/features/standalone-container/RUNBOOK.md)
for platform selection, startup and acceptance.

## App projects

NED Core, CLI and COM live in separate private project roots under [`apps/`](apps/README.md):
`apps/core`, `apps/cli` and `apps/com`. They share one root dependency
lockfile, compatible release and installation. Shared domain/runtime primitives
remain in `src/`; compatibility entrypoints delegate to the app-owned source.

Run `npm ci` at the repository root, then `node bin/ned.js --help`.
See the [layout contract](docs/features/app-layout/SPEC.md) and
[NED API v1 specification](docs/api.md) and [architecture](docs/architecture.md).
