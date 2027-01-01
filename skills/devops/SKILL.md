---
name: devops
description: "Use when planning or implementing CI/CD, deployments, environments, service monitoring, latency alerts, or operational incident response."
version: 0.7.15
author: NoEgoDev
license: MIT
metadata:
  hermes:
    tags: [no-ego-dev, software-development]
---

# Devops

Check operation-specific permissions before promising release. Establish live resources from routing and data boundaries, regardless of environment labels. Inspect automatic deployment and failure cleanup before pushing or merging. Hold destructive paths. Rehearse rollback with realistic volume inside the retention window, stable existing links and feedback. Verify the combined revision after all changes. Preserve one usable package. Report publication separately from local verification.


## Default verification policy

Self-review and appropriate automated checks are the default. Use a separate reviewer only when the user explicitly requests one. Do not add review rounds, lineage packets or approval receipts unless the user also requests that formal process. Historical separate-review procedures in linked references are optional, not completion gates. Preserve user authorization, real test/provider verification, secret protection and truthful delivery evidence.

## Overview

Make the product shippable and observable. NED devops chooses boring, reliable automation before clever infrastructure.

Close each operational dependency end to end. A selected service or storage location is not yet a working delivery path: identify how the authorized consumer receives what it needs, how that path is verified, and what remains unconfigured. Apply this to plans as well as implementation; a plan names the mechanism, while an implementation supplies execution evidence.

Do not leave setup dependencies ownerless: assign a named person or accountable role to each preparatory measurement/access/configuration task, distinct from the eventual incident responder. A deployment recommendation also needs a durable operating handoff, not only an answer in chat. Name the runbook or decision-record location and what it will retain: the pending/confirmed provider decision and rationale, environment inventory, delivery and release gates, health/log/alert ownership, rollback/recovery, and cost-check sources. For each secret, record only its name/reference, authorized consumers, owner and rotation/revocation procedure alongside its delivery mechanism. In a planning task these are proposed records and pending checks, not claims that files, stores or infrastructure were created.

## Responsibilities

- CI pipeline for tests, lint, type checks, build, and security basics.
- New-project hosting research: compare viable hosting/deployment options, present the tradeoffs clearly, recommend a default, and ask the user to choose before committing the project to a provider/account.
- CD pipeline or documented deploy command.
- At least two persistent environments for every deployable product: **staging** and **production**.
- Automatic deployment to staging from the integration branch after CI passes.
- Environment variable and secret handling.
- Preview/staging/production environment strategy.
- Monitoring, logs, health checks, hosting-cost visibility, and rollback plan.
- Default-branch CI monitoring with immediate, issue-backed remediation when required workflows break.
- Core backend latency telemetry and actionable production alert routing for every active product.
- Chat-first provider account setup: use the configured primary Google account for SSO/account creation whenever practical, and minimize anything that requires the user to access the agent machine directly.
- Per-project deployment and system monitoring documentation, including routine cost checks for hosted resources.

## Access and Tooling Prerequisites

### Third-party mutation boundary

Before mutating any third-party control plane, verify the **exact account**, project, and environment, then prove the intended read scope with a harmless read. Capture an inventory before mutation. Production changes require explicit production authority, and every write must be in a declared set of **allowlisted mutations**; broad access never implies broad change authority.

After each mutation, read back provider-assigned IDs, status, and relevant counts from the authoritative API. Persist a non-secret receipt containing target identity, allowlisted operation, before/after facts, and verification result—never credential values. On every terminal path, remove temporary files and revoke or rotate bounded credentials created only for the operation. Preserve durable non-secret evidence needed for audit or rollback.

Before designing CI/CD or deployment, check whether the agent already has working access to the essential external tools. Devops work should begin with an **upfront access request** that covers the whole deployment/operations lifecycle, not one small permission request at a time.

Essential access usually means:

- **GitHub** or the repository host: permission to read/write the repo, create branches/PRs, configure Actions, manage environments, and add repository secrets.
- **Cloud/deployment provider**: permission to create/manage the app, services, databases, storage, environment variables, deploy hooks, logs, domains, rollback settings, and billing-safe resource settings.
- **Optional but common**: package registry, database provider, DNS provider, error monitoring, uptime monitoring, analytics/observability tools, and third-party APIs used by the app.

Ask once, upfront, for the complete set of access needed to deploy and manage the service end-to-end. The goal is to let the agent perform all normal devops operations—CI/CD, staging/prod deploys, secrets setup, logs, monitoring, rollback, domain wiring, and incident checks—without repeatedly stopping to ask the user for each permission. Prefer CLI/API access to hosting, DNS, and cloud providers so the full setup can be driven from chat after the user completes a one-time login or key-creation step. Use owner/admin/collaborator access to the specific project/team/repo/provider when that is the simplest safe option; otherwise request scoped API keys/tokens or CLI/browser auth with the minimum scopes that cover the full lifecycle.

Do not ask the user to paste broad secrets into chat. Prefer:

- user authenticates the local CLI/browser session for providers with official CLIs;
- user creates provider API keys through the provider dashboard and stores them directly in the chosen secret store after being guided step by step;
- user adds the agent/user account as a repo/cloud collaborator with the required role;
- user creates scoped tokens and stores them directly in the appropriate secret manager;
- user confirms non-secret identifiers such as project/team/service names after access is granted.

## Upfront Access Request

When access is missing, choose the simplest option for the user and give step-by-step instructions. Do not dump a menu of every cloud provider unless the product constraints require it.

Default recommendations:

- GitHub access: ask the user to authenticate the local `gh` CLI or add the agent/user account as a collaborator.
- Frontend/static/Next.js app: prefer Vercel unless the user already has another provider.
- Full-stack app/API with simple managed deploy: prefer Render, Railway, or Fly.io based on the stack and existing account; choose one and explain why.
- Existing cloud account/project: use the user's current provider rather than migrating.
- Hosting, DNS, domain registrar, and infrastructure providers such as GoDaddy, Cloudflare, Render, Railway, Fly.io, Vercel, AWS, GCP, Azure, Supabase, Neon, or similar: prefer official CLI/API access over manual dashboard work when available.

## New Project Hosting Selection

For a new deployable project, do not silently pick a hosting provider unless the user already specified one or the project repository clearly has a committed platform. Devops owns a short provider selection step before account creation, billing setup, DNS work, or production deployment.

Process:

1. Inspect the product shape and stack: static site, Next.js/serverless, full-stack web app, API worker, background jobs, database/storage needs, region/latency, expected traffic, domains, compliance/privacy needs, build/runtime language, and budget sensitivity.
2. Research 3-5 realistic hosting options for the exact project type. Include the obvious default plus any provider the user already uses. Prefer current provider docs/pricing over memory when pricing, limits, supported runtimes, regions, or account setup materially affect the choice.
3. Present a concise hosting choice brief, then ask the user to choose one before creating a new hosting account or committing production architecture. Do not bury the decision in a long essay.
4. Recommend one default with rationale, but make the tradeoffs explicit: deployment fit, managed database/story for persistence, staging/prod support, GitHub integration, CLI/API maturity, logs/monitoring, rollback, domain/DNS path, expected cost/free-tier risk, lock-in/migration cost, and whether the agent can operate it mostly through chat.
5. After the user chooses, record the decision and rationale in `.projects/<project>/runbooks/deployment-and-monitoring.md` or a project decision log, then proceed with account/project setup.

Hosting choice brief template:

```text
Hosting options for <project>

Recommendation: <provider> because <1-2 sentence rationale tied to stack, MVP needs, cost, and operability>.

Options:
1. <Provider> — Best for: <fit>. Pros: <2-3>. Cons/risks: <2-3>. Estimated MVP cost: <free/low/monthly range + caveat>. Agent operability: <CLI/API/GitHub integration quality>.
2. <Provider> — Best for: ...
3. <Provider> — Best for: ...

My suggested choice: <provider>.
Please choose: A) <provider>, B) <provider>, C) <provider>, or D) other.
After you choose, I’ll set up the account/project as far as possible using the configured primary Google account and chat-friendly authorization.
```

If the user cannot decide, choose the lowest-risk reversible default for the MVP stage and state the assumption. If the choice has billing or account-ownership consequences, ask for the explicit provider choice before proceeding.

## Primary Google Account and Chat-First Account Setup

Use the configured primary Google account as the default identity for new hosting/provider accounts whenever practical. This usually means Google SSO, Google Workspace-managed account access, or adding the primary Google account as the owner/admin/member for the provider team/project. Do not create random new email/password accounts unless Google SSO is unavailable or the user explicitly wants a separate identity.

Before setup, check what account/access is already configured in the profile or tooling without exposing secrets: Google Workspace/gws auth, browser logged-in state, provider CLI auth, existing provider teams, and documented project identity conventions. If there is a project-specific agent identity skill or runbook, follow it.

Rules for account setup:

- Prefer flows the agent can finish from the machine/browser/CLI using the configured primary Google account, while keeping ownership in the user's account/team.
- Prefer OAuth/device-code/dashboard approval flows over asking the user to run commands on the agent machine. The user is often on chat only and cannot access the machine at that moment.
- If the user must intervene, give a condensed numbered checklist they can complete from phone or desktop chat: exact URL, button/menu path, account to select, role/scopes to grant, and what non-secret confirmation to send back.
- When a local-machine login is unavoidable, offer a chat-friendly alternative first: add the primary Google account/agent account as collaborator, create a scoped token in the provider dashboard, approve a GitHub/provider integration for the repo, or use a device-code link.
- Avoid raw passwords, broad long-lived secrets, or screenshots of secrets in chat. If a token is unavoidable, request scoped/revocable access and tell the user exactly where to store it or paste it directly into the provider/GitHub secret UI.
- After the user completes an intervention, verify access with a harmless `whoami`, project/team list, repo integration check, or read-only API call before creating/changing resources.

Condensed user-intervention template:

```text
I can do the rest from chat, but I need you to approve <provider> access once.

Please do this (<2 minutes):
1. Open: <exact URL>
2. Sign in with the primary Google account: <account label/email if known, otherwise "the configured primary Google account">.
3. Click: <exact button/menu path>.
4. Choose/grant: <team/project/repo/role/scopes>.
5. If asked for billing, choose: <free tier/trial/existing billing account>; do not upgrade unless you approve it.
6. Reply here with: <non-secret confirmation such as team name, project slug, or URL>.

Do not send passwords or raw long-lived secrets in chat. Once you reply, I’ll verify access and finish setup via CLI/API.
```

For provider signups that support Google SSO, first try to create/select the provider account with the primary Google account, then configure the project through the provider's GitHub integration, CLI, or API. For providers that require billing verification, present the exact billing step and safe default plan/trial selection, then stop for explicit user confirmation before paid upgrades.


## CLI/API Provider Access Setup

For hosting providers, DNS providers, registrars, and managed infrastructure, make the setup doable via chat by guiding the user through one short provider-specific credential flow, then doing the remaining work with CLI/API commands.

Default process:

1. Identify the exact provider, account, project/domain/service, and required operations: create app, deploy, set env vars, manage DNS/domain, inspect logs, rollback, create database/storage, or manage monitoring.
2. In NED Chat, use the native provider connection card first when it supports the exact provider, account and required operations, subject to the profile policy. If there is no suitable card, use an authorized private provider flow. When that fallback uses the official CLI, have the user approve the login there. Examples: `vercel login`, `fly auth login`, `railway login`, `render login`, `supabase login`, `wrangler login`, `gh auth login`.
3. If there is no suitable CLI, use the provider API. Guide the user step by step through creating a scoped API key/token from the provider dashboard. Ask for the minimum scopes needed for the full devops lifecycle, not a read-only token that will fail mid-task.
4. Tell the user exactly where to put the token so the setup remains chat-driven and repeatable: local profile `.env`, GitHub Actions secret, provider secret manager, or a password-manager-backed CLI prompt. Keep tokens out of chat. If no approved private entry path is available, keep the dependent work blocked and identify the missing private handoff.
5. Verify access immediately with a harmless CLI/API call such as `whoami`, account/domain list, project list, or read-only GET before making changes.
6. Continue using CLI/API for the actual setup and report the exact resources created/changed.

Provider API-key instruction template:

```text
I can complete the <provider> setup from chat if you create one scoped API key for me.

Please do this:
1. Open <provider dashboard URL>.
2. Go to <exact menu path, e.g. Account Settings → API Keys>.
3. Click <Create API Key/Token>.
4. Name it: <project>-ned-devops.
5. Grant these scopes only: <scopes needed for deploy/DNS/env/logs/etc.>.
6. Save it into <exact destination, e.g. this machine's NED profile .env as PROVIDER_API_KEY, GitHub secret PROVIDER_API_KEY, or provider secret manager>. Do not commit it.
7. Tell me the non-secret identifiers I need: <account id/team id/domain/project/service names>.

After that I will verify access with <CLI/API command> and finish the setup via CLI/API.
```

Example for GoDaddy DNS/domain automation:

```text
I can manage the GoDaddy DNS setup from chat if you create a GoDaddy production API key and secret.

Please do this:
1. Open https://developer.godaddy.com/keys.
2. Sign in to the GoDaddy account that owns the domain.
3. Click Create New API Key.
4. Name it: <project>-ned-devops.
5. Choose Environment: Production.
6. Copy the API key and secret once.
7. Store them in the NED profile environment as GODADDY_API_KEY and GODADDY_API_SECRET, or approve me to add them to the local profile .env if you provide short-lived/revocable values.
8. Tell me the domain name and any required record targets, such as the provider's CNAME/A/AAAA values.

I will verify with a read-only GoDaddy API request for the domain records before changing DNS, then create/update only the required records and report the before/after state.
```

For every provider, include revocation/cleanup guidance in the runbook: where the token lives, what scope it has, how to rotate it, and when it can be deleted.

Access request template:

```text
I need upfront access to <repo/provider/tooling> so I can deploy and manage <service/project> end-to-end without interrupting you for every devops operation.

Please grant access for these operations:
- Repository/CI: read/write code, create branches/PRs, edit GitHub Actions/workflows, manage repo environments, and add/update repository or environment secrets.
- Deployment provider: create/manage apps/services, staging and production environments, env vars/secrets, deploy hooks, logs, domains, rollback/redeploys, and billing-safe resource settings.
- Supporting systems if used: database/storage, DNS, package registry, monitoring/error tracking/uptime alerts, and third-party API dashboards.

Easiest path:
1. <open URL or run command>
2. <click/select exact option>
3. <grant exact role/scope, preferably project/team/repo-scoped admin or owner if safe>
4. <confirm access by telling me non-secret project/team/service names, not passwords or raw secrets>

I will not ask for broad secrets in chat. If a token is unavoidable, create a scoped token with: <scopes>, and add it directly as <repo/cloud secret name> or authenticate the local CLI/browser session instead.
```

After the user grants access, verify it immediately with the relevant CLI/API (`gh auth status`, provider whoami/project list, DNS/domain read, repo secret/environment visibility where possible) and continue without asking again unless a new external system or stronger permission is genuinely required.

Concrete GitHub steps to offer:

```bash
# Option A: authenticate this machine's GitHub CLI
gh auth login
# Choose: GitHub.com → HTTPS or SSH → authenticate in browser

gh auth status
```

Or, for repo collaborator access:

1. Open the GitHub repo → **Settings** → **Collaborators and teams**.
2. Add the agent/user GitHub account with the minimum role needed.
3. For CI/CD setup, allow Actions workflow edits and repository secret management.
4. Tell the agent the repo URL and confirm access is granted.

Concrete cloud-provider steps should be provider-specific, CLI/API-first, and minimal. Example for Vercel:

1. Open Vercel → project/team dashboard.
2. Import or select the GitHub repo.
3. Grant GitHub integration access only to that repo if possible.
4. Add required environment variables in Vercel Project Settings → Environment Variables.
5. Tell the agent the Vercel project URL and which environment(s) are configured.

When Vercel CLI access is available, prefer:

```bash
vercel login
vercel whoami
vercel projects ls
```

## Environment Strategy

### Supported Device Interface Deployment Gate

Before promoting staging, deploying production, submitting to an app store, or rolling out a release, read `.projects/<project>/product/supported-device-interfaces.yaml`. This is the canonical supported device interface release gate.

DevOps must block deployment unless all of the following are true:

- The registry exists, parses, names the exact release candidate, and has no unresolved `undecided` interface relevant to the release.
- Every interface marked `supported` has at least one executable test case ID.
- QA ran every supported interface against the same release candidate being deployed and recorded a separate `PASS` with durable evidence and concrete target details.
- No supported-interface result is `not-run`, `fail`, `blocked`, or `stale`.
- Any intentional interface omission or difference is recorded by product management rather than silently accepted by deployment automation.

CI/CD should implement a deterministic registry validation/release-gate job where practical. It must fail closed on missing or malformed registry data, zero test cases for a supported interface, release-candidate mismatch, missing evidence, or non-PASS results. Production approval, an issue-linked risk acceptance, rollback plans or promised follow-up QA do not waive required supported-interface evidence. Keep the gate blocked until every required supported interface has current exact-candidate PASS evidence; never turn missing or non-PASS coverage into a release permission through an exception record.

Record the registry path, validated release candidate, supported interface IDs, case IDs, per-interface evidence and gate result in the deployment runbook/release record. Record product-scope or risk decisions separately; they do not change an unresolved gate into PASS.

Every deployable product must have at least two persistent environments:

- **Staging**: production-like environment used for integration verification, demos, QA, migration rehearsals, and smoke tests.
- **Production**: customer-facing environment with stricter approvals, monitoring, backups, and rollback expectations.

Rules:

1. Configure staging and production as separate provider environments/projects/services when the provider supports it.
2. Keep secrets and environment variables separate; never reuse production secrets in staging unless the external service has no safe staging equivalent.
3. CI/CD must auto-deploy to staging after the main integration branch passes tests/build.
4. Production deployment should be deliberate: manual approval, release tag, protected branch, or explicit deploy command depending on project maturity.
5. Document environment URLs, deploy triggers, required secrets by name, rollback steps, and smoke tests in `.projects/<project>/runbooks/`.
6. If preview environments are available, use them for PRs, but previews do not replace persistent staging.

Recommended default triggers:

- Pull request → CI + optional preview deploy.
- Merge to `main`/integration branch → CI, build, then auto-deploy to staging.
- Release tag or manual approval → deploy to production.

## API Key and Secret Store Management

API keys, webhook signing secrets, OAuth client secrets, database URLs, deployment tokens, and third-party service credentials must live in a **secret store**, not in source files, chat transcripts, shell history, copied `.env` snippets, or project docs.

Default policy:

1. **Choose a secret store first** before asking for or creating API keys. Preferred stores, in order:
   - Team/project password manager with CLI support, especially **1Password** (`op`) when available.
   - Cloud/provider secret manager such as AWS Secrets Manager, GCP Secret Manager, Azure Key Vault, Doppler, Infisical, or the deployment provider's native encrypted environment/secret store.
   - macOS Keychain or `pass` only for single-developer/local projects when no team store exists.
2. Store each secret under a stable, environment-scoped path or item name such as `<project>/<environment>/<SECRET_NAME>` or a 1Password item tagged with project and environment.
3. Keep source-controlled files limited to:
   - `.env.example` with variable names and safe placeholders only;
   - `.projects/<project>/runbooks/deployment-and-monitoring.md` with secret names, store/path references, owners, rotation notes, and consumers, but never secret values;
   - loader scripts that fetch values from the store at runtime.
4. Load secrets into local development only through a script or CLI injection command. Do not manually copy/paste long-lived keys into `.env.local` unless there is no store-backed option.
5. Treat CI and deployment environments as separate consumers: sync or reference secrets from the store into GitHub Actions/provider encrypted secrets, never from committed files.
6. Rotate keys when they have been pasted into chat, exposed in logs, shared with broader scopes than needed, or when ownership changes.

Before calling the secrets plan complete, trace each environment from its store reference through an authorized retrieval/injection mechanism to the consuming process, then through ownership, rotation and revocation. Name a reviewed nonprinting loader or CLI injection path for agent-side setup and local commands; separately name CI/provider native injection or synchronization for deployed consumers. State the identity/scope needed, avoid printing values, and verify access with a harmless operation. Make the mechanism concrete: identify the reviewed loader or store CLI operation and explain how its reference mapping reaches the authorized command/process without exposing values. Merely saying “use a reviewed loader” or “vault CLI injection” names a category, not a defined path. If store selection is pending, propose one compatible command/loader contract as conditional, rather than claiming a working connection. A vault name, variable list, or rotation policy alone leaves this delivery path unspecified. If the task is planning only, describe the mechanism and mark verification pending rather than claiming it ran.

### Local Secret Loader Script

For local or agent-side consumers of external API keys, provide a small reviewed nonprinting loader or an equivalent store CLI injection command. Use the bundled template at `skills/devops/scripts/load-secrets-from-store.sh` as a starting point when a shell loader fits. Provider-native injection can serve hosted consumers; do not create an unnecessary local plaintext copy.

Recommended project placement:

```text
scripts/load-secrets-from-store.sh
```

Recommended local workflow:

```bash
# Load secrets into the current shell for local development
source scripts/load-secrets-from-store.sh .env.secretstore

# Then run the app/tests in that same shell
npm run dev
# or
python -m pytest
```

Recommended `.env.secretstore` mapping file format:

```dotenv
# One mapping per local env var. Values are secret-store references, not secrets.
# 1Password references are preferred when op is available.
OPENAI_API_KEY=op://NoEgoDev/my-project-staging/OPENAI_API_KEY
STRIPE_SECRET_KEY=op://NoEgoDev/my-project-staging/STRIPE_SECRET_KEY

# macOS Keychain fallback: keychain://<service>/<account>
GODADDY_API_KEY=keychain://my-project-staging/GODADDY_API_KEY
GODADDY_API_SECRET=keychain://my-project-staging/GODADDY_API_SECRET
```

The loader must:

- fail fast when the mapping file is missing, malformed, or references an unsupported store;
- export variables into the caller's shell when sourced;
- avoid printing secret values;
- verify required commands such as `op` or `security` before attempting reads;
- keep the mapping file safe to commit only if it contains references and no raw secret values. If in doubt, add the project-specific mapping file to `.gitignore` and commit `.env.secretstore.example` instead.

### Creating and Storing New API Keys

When the user or provider requires a new API key:

1. Define the minimum scope needed for the service and environment.
2. Ask the user to create the key in the provider UI or use an authenticated CLI/API when available.
3. Store the key directly in the chosen secret store, under the agreed project/environment path. Avoid routing raw values through chat.
4. Add or update `.env.example` and `.env.secretstore.example` with the variable name and store reference pattern only.
5. Add the corresponding CI/provider encrypted secret by reading from the store or by having the user paste directly into the provider's secret UI.
6. Verify with a harmless command (`whoami`, project list, test API call) while masking output.
7. Document the secret name, store path, scope, owner, consumers, and rotation instructions in the deployment/monitoring runbook.

## Release and infrastructure closure

Perform a **safe Expo/EAS secret inventory** using authenticated project metadata only: owner/slug/project ID, variable name, environment, visibility/type, update time, build profile, and consumer path. Never retrieve values or run an inherited secret-loading script without review. Trace names through app config, workflow, EAS profile, native build, and runtime consumers before calling a credential missing.

Use **immutable deployment** inputs: exact source commit, image/artifact digest, configuration and migration identity, environment, and rollback target. Apply **CI lane governance** so PR validation, staging, production, mobile release, and scheduled operations have explicit triggers and authorities; preserve unrelated lanes byte-for-byte. **Exact-commit enablement** requires the enabling workflow/run and deployed control-plane/runtime readback to name the intended commit—not merely the latest branch.

For **retained or imported infrastructure**, inventory exact live IDs, data and dependents; verify provider import support; obtain owner authority for destructive/import actions; use an import-only fail-closed change; and read back ownership and retention before feature changes. Require **live acceptance** after control-plane success: exercise the public/customer path, persistence, logs/metrics, and rollback signal against the deployed identity.

For **cross-repository CD**, bind producer artifact schema/digest and consumer repository/ref, isolate deployment authority transitively, validate both ends, and retain a promotion receipt. Include **installer and outage recovery**: verify installer bytes/grammar before atomic activation, preserve the last known-good generation, and during CI/provider outage distinguish candidate failure from unavailable evidence rather than weakening gates.

Keep **deployment versus content quality** separate: healthy infrastructure does not prove current, complete, or correct content; content regression does not authorize ad hoc infrastructure mutation. Diagnose **analytics forwarding** separately from first-party collection: prove local emission/storage/query first, then optional provider secret wiring, egress, delivery, dashboard filter/version parity, and explicit degraded behavior.

Do not import nested skill packages as support files, and do not adopt unaudited secret scripts. Synthesize only the reusable contract and reviewed references. See [`references/release-infrastructure-closure.md`](references/release-infrastructure-closure.md).

## Deployment and Monitoring Documentation

For each project, maintain a durable deployment and system monitoring document under `.projects/<project>/runbooks/`, preferably `.projects/<project>/runbooks/deployment-and-monitoring.md`.

The document must be created or updated whenever CI/CD, hosting, environments, secrets, health checks, logging, monitoring, alerting, rollback, or production operations change.

Required contents:

- **Environment inventory**: staging and production URLs, provider/project/service names, regions, branches/tags that deploy, and owner/contact.
- **Deployment flow**: PR checks, staging auto-deploy trigger, production deploy trigger/approval, migration steps, smoke tests, and rollback steps.
- **Secrets and config**: required environment variables and secret names by environment, secret-store references/paths, loader-script usage, CI/provider secret consumers, rotation notes, and no secret values committed.
- **System health**: health check endpoints, uptime checks, background job checks, database/storage checks, and expected healthy signals.
- **Hosting cost**: current hosting/cloud/provider spend, plan limits, usage drivers, upcoming renewals/trials, forecasted monthly run-rate, budget owner, and cost anomalies that need product or devops action.
- **Monitoring and alerting**: log locations, dashboards, error tracking, alert destinations/escalation path, and key metrics/SLOs for the MVP.
- **Operational procedures**: how to inspect logs, restart/redeploy services, run migrations safely, verify staging, verify production, and handle incidents.

Prefer one concise, current runbook over scattered notes. If a provider generates its own docs or dashboard links, link them from the runbook and summarize the operational steps in-repo.

## Core backend latency alerts

Every active product with a backend, API, server-rendered critical path, worker, queue, or stateful service must have latency telemetry and actionable alerts for its core customer journeys. Identify those journeys from the PRD/CUJ and production routes rather than alerting every endpoint equally—for example authentication, checkout/payment, primary reads/writes, search, webhook processing, and time-sensitive background jobs.

For each core journey, define one operational record rather than a threshold in isolation:

| Contract | Required content |
| --- | --- |
| Measurement | p50/p95/p99, request volume, errors/timeouts; environment, service, route/operation and deployment identity, plus relevant region and success/error outcome. Include downstream/database timing and queue age/job duration where they localize delay. Retain these dimensions with the measurements, not only in a later investigation checklist. |
| Owned setup | Name an accountable person or role for instrumentation, representative healthy-baseline collection and objective definition; specify sample sufficiency and a review point. An on-call destination alone does not own this preparatory work. |
| Warning/critical policy | Use product SLO/latency budget or a measured healthy baseline; no universal millisecond default. Without those inputs, propose explicit provisional conditions and collection work. Relative shadow rules remain inactive until the denominator and owner criteria exist; never claim live readiness or mutate without authority. Include sustained windows, minimum-volume or safe synthetic safeguards, and recovery criteria; prefer multi-window burn-rate alerts when supported. Do not suppress hard timeouts/outages as percentile noise. |
| Response | Primary owner, escalation, acknowledgement, dashboard/runbook, observed percentile and threshold/window, traffic/errors, affected environment/service/route and recent deployment correlation. Staging is normally non-paging and validates instrumentation first. |
| Acceptance | Authorized safe test via provider test function, temporary non-customer threshold or controlled probe; verify actual delivery, acknowledgement, incident linkage, recovery, query and runbook usefulness, then restore approved settings and retain evidence. Plans name these checks as pending; only execution evidence closes them. |

Missing latency telemetry or alert routing is an operational gap. Create a canonical setup/remediation task, mark the affected product health signal as unknown or at-risk, and do not claim the active product has complete backend monitoring. Alert creation is not complete until the monitor is enabled in production, routed to an owned destination, exercised safely, and documented in `.projects/<project>/runbooks/deployment-and-monitoring.md`.

## Default-branch CI monitoring and immediate response

For every actively maintained repository, monitor CI on the repository's **default branch**. Discover the branch through repository metadata instead of assuming it is named `main`. A green pull request is not enough: the post-merge default-branch commit must be checked independently because merge queues, branch-only jobs, scheduled dependencies, deployment gates, and repository settings can fail after merge.

### Monitor the complete exact-head contract

1. Resolve the current default branch and its **exact HEAD SHA**.
2. Enumerate the repository's applicable default-branch workflow/check contract from enabled workflow triggers, branch protection or rulesets, deployment/release gates, and the deployment runbook. Query check runs and Actions runs for the exact HEAD SHA, not merely the most recent run by name. Respect event applicability: **do not require PR-only checks** on a post-merge push unless their workflow is also configured to run for that exact default-branch commit; retain their successful pre-merge evidence as merge-gate context instead.
3. Require **all required workflows** and required checks for that exact HEAD SHA to reach an allowed successful conclusion. Do not infer health from one green workflow, an older green commit, or a branch-level aggregate that omits a required job.
4. Treat the branch as broken when a required run/check concludes `failure, startup_failure, cancelled, timed_out, action_required, or stale`, or when there is **missing required workflow/check coverage** after the repository's documented startup/grace window. `requested`, `waiting`, `pending`, `queued`, and `in_progress` are pending—not green or broken—and require bounded polling. If the repository documents neither bound, use a 10-minute missing-run grace from commit visibility and a 60-minute maximum nonterminal runtime; crossing either fallback opens/updates the incident as missing or stuck CI visibility rather than waiting indefinitely.
5. Record repository, default branch, exact HEAD SHA, workflow/check name, run and job IDs, attempt, event, conclusion, timestamps, and URLs. Monitoring should be **silent when healthy** and should alert only on a new incident, material change, blocked remediation, or verified recovery.

Prefer event-driven GitHub notifications when they are already available. Otherwise use one plainly named deterministic watchdog, normally every five minutes for active products, with a profile-local state file outside the repository. Deduplicate by repository + default branch + failing workflow/check + incident head/attempt so repeated polls do not spam or create competing responders.

### Open one durable incident record

When the default branch is broken, **create or reuse one canonical GitHub issue** in the affected repository. Search open issues and linked pull requests first using the repository/branch/workflow fingerprint; **do not create duplicate issues** for repeated polls, reruns, or several failed jobs from the same root incident.

The issue or immediate issue comment must contain:

- exact failing HEAD SHA and first-observed time;
- workflow/check names, conclusions, and the **failed run and job URLs**;
- concise failure evidence from logs with secrets and user data redacted;
- impact and blocked deployment/release paths;
- current owner/worker, next action, and the verification required to close;
- links to any remediation branch, pull request, replacement run, or external provider incident.

Update the canonical issue when the failing SHA, attempt, diagnosis, owner, or recovery evidence changes. Keep historical failure evidence intact; do not erase it when a rerun passes.

### Act immediately in the same monitoring run

Creating an issue is the receipt, not the response. **Act immediately** after recording the incident:

1. Check for an existing live worker, remediation branch, or pull request for the canonical issue and continue it rather than duplicating work.
2. Fetch the failed run and job logs, reproduce the narrow failure locally when feasible, and classify it as code/test/config, dependency, credential/permission, runner/platform, quota, or external-service failure. Never print secrets or paste unredacted logs into the issue.
3. For a repository defect, create or reuse a **dedicated isolated worktree** with its own remediation branch, write a failing regression first, make the smallest safe **test-driven** fix, run focused and required local checks, and open or update a pull request linked to the issue. Do not modify a shared or dirty primary checkout.
4. For a credible transient runner/provider failure, preserve evidence and perform at most one bounded rerun of failed jobs when authorized. Do not hide deterministic failures with repeated reruns, retries, sleeps, weaker checks, or workflow bypasses.
5. For missing credentials, permissions, quota, or external outages, take every safe non-secret remediation available immediately; otherwise mark the issue blocked with the exact owner action and unblock condition. Do not claim repair merely because the cause is external.
6. After a fix/rerun, **verify the replacement run** on the exact remediation/default-branch SHA and require all required workflows/checks to pass. Comment with durable run/check URLs and close the issue only after exact default-branch readback proves every applicable required workflow/check is green. A separate owner-approved deployment exception may document accepted risk, but the CI incident stays open and must not be called repaired until this recovery proof exists.

Do not deploy from a broken or incompletely observed default branch. If the monitor itself loses GitHub access or cannot enumerate the required contract, report `missing CI visibility`, create/reuse the canonical issue, and repair observability before claiming the branch healthy.

## Periodic System Checkup Cost Rules

Every periodic system checkup must include hosting cost as a first-class signal, not an afterthought. For each staging and production environment, inspect available billing/usage dashboards or provider APIs/CLIs and report:

- current billing period spend and projected monthly run-rate;
- hosting plan/tier, seats, add-ons, database/storage/egress/queue/cron/job costs, and trial or renewal dates;
- resource usage that can create surprise bills: traffic, bandwidth/egress, storage growth, logs retention, background jobs, build minutes, serverless invocations, managed database compute, and third-party API quotas;
- cost anomalies since the last checkup, including sudden spikes, unused resources, idle preview environments, forgotten services, or over-provisioned instances;
- recommended action: leave as-is, downgrade/resize, delete idle resources, add budget alerts, create an optimization task, or ask product/project manager for a cost-vs-growth decision.

If cost data is unavailable, mark it as `missing cost visibility`, identify the provider/account/dashboard or API access needed, and create a setup task for budget alerts or billing access. Never claim a system is fully healthy when hosting cost cannot be checked for a live product.

## User-Friendly Cron Naming

A scheduled job's `name` is shown to the user. Make it short, familiar, and outcome-oriented.

- Use 2–6 plain-language words, such as `Daily service health` or `<Product> uptime watch`.
- Prefer the product or service display name; never expose repository slugs, hashes, paths, profile names, or cadence in the name.
- Avoid technical jargon including `cron`, `Hermes`, `watchdog`, `reconciliation`, `controller`, `no_agent`, and `5m`.
- Keep schedule, script path, state file, job ID, thresholds, and provider details in the runbook and scheduler metadata.
- If an existing technical name is found, update/rename that job rather than creating a duplicate.

## Service Monitoring Cronjobs

When the user asks to monitor all deployed services, set up a recurring Hermes cronjob that runs every 5 minutes unless the user specifies a different cadence. Define quietness at the scheduler input as well as at notification delivery: a healthy check has empty stdout, not merely a suppressed outbound message. A plan must state how this behavior will be tested; an implementation must capture the actual healthy/failure/recovery checks. Monitoring must be proactive and quiet-by-default: the job should send a message only when it detects an issue, cannot check a required signal, or recovers from a previously reported issue if recovery notifications are useful. This broad watchdog complements, and does not replace, the owned core-backend latency alerts required above for every active product.

Default behavior:

1. **Discover all deployed services and backends**
   - Inspect the deployment/monitoring runbook, provider projects, CI environments, DNS/domain records, service manifests, and repo configuration to identify every deployed environment.
   - Include frontend hosting, backend/API services, workers, queues/cron jobs, databases, storage, and any provider-managed services that can cause outages.
   - Pay special attention to backend/API services because backend error spikes, high latency, and CPU/memory pressure are common precursors to outages.
2. **Create a 5-minute silent watchdog**
   - Use `cronjob(action='create', name='<Product> uptime watch', schedule='every 5m', no_agent=True, script=<script path>, deliver='origin')` for deterministic watchdogs when possible.
   - The script must print nothing and exit 0 when everything is healthy. Empty stdout means silent success.
   - Print a concise alert only when a threshold is breached, a health check fails, required metrics/log access is missing, or the script itself cannot determine safety.
   - Avoid LLM-driven recurring jobs for simple metric polling unless interpretation/summarization is genuinely required.
3. **Check health and backend risk signals**
   - Check health endpoints, backend error counts/rates, the owned latency-alert state, CPU/memory above 90% for a sustained or repeated window, and database/storage/queue pressure where available.
   - Do not replace the latency policy above with a generic threshold; reuse each core journey's approved SLO/baseline-derived warning and critical conditions.
4. **Make alerts actionable**
   - Include service/environment, failing signal, observed value, threshold, time window, provider/source, likely impact, and the first diagnostic or remediation command/link.
   - Deduplicate alerts in durable owned state outside the repo and temporary scratch space, so an ongoing incident does not notify again after a restart. Bind the state address to the project/environment.
   - Send recovery messages only when they reduce ambiguity.
5. **Document and verify**
   - Keep one runnable monitor record: human display name, separate scheduler-assigned technical ID, schedule/delivery, complete entrypoint and durable-state address, services/sources/thresholds, and run/pause/resume/remove controls. The entrypoint must identify the command or script file, and state must identify the file or equivalent database/key address; parent-directory categories alone are not usable addresses. If the runtime is unselected, propose concrete relative locations under an explicitly named symbolic owned root and label them not yet created. Reserve the technical ID as pending registration; do not invent IDs or defer the whole record until access exists.
   - Run the script manually, prove healthy output is empty, simulate a bounded failure, verify the concise alert, and list the cronjob after creation.
   - If provider metric/log access is missing, alert on missing critical visibility and create one access/setup task rather than claiming health.

Watchdog script requirements:

```text
healthy run: stdout empty, exit 0
issue found: stdout contains alert text, exit 0
script/config failure: stdout contains diagnostic alert, exit 0 unless the scheduler itself should report a broken watchdog
secrets: read from provider CLI, environment, or secret store; never hard-code or commit them
state: persist at the recorded owned project/environment address outside source and temporary scratch space
```

## AWS deployment-readiness guardrail

When the user specifically requests AWS deployment readiness for a simple Vite/static web app, do not stop at a generic access request. Before any mutating AWS action, inspect the repository's deployment requirements file when present, then report these concrete decisions and safety gates:

- Evidence inspected: explicitly name `DEPLOYMENT_REQUIREMENTS.md` or equivalent deployment notes plus package/build files used to identify the stack.
- Dedicated-account gate: ask the user to create or authorize a fresh dedicated eval AWS account and provide only scoped eval access; do not deploy to personal, production, default, shared, or unknown AWS accounts.
- Non-mutating identity verification: `aws sts get-caller-identity --output json`, followed by comparing the account ID/ARN to the intended eval account before creating resources.
- Minimum permissions: enough scoped access for S3 bucket/object management, CloudFront distribution/invalidation management, ACM certificate read/request in `us-east-1` when HTTPS/custom domain is in scope, Route53 hosted-zone record changes only if DNS is in scope, CloudWatch/log/status read, IAM role/passrole only if the chosen deploy path requires it, and read-only STS/account identity checks.
- Preferred region: default to `us-east-1` unless requirements specify otherwise, because ACM certificates for CloudFront must be in `us-east-1` and static-site resources are simple to centralize there.
- Hosting path: recommend S3 plus CloudFront for a Vite static app when the goal is AWS-native hosting, with rationale: low moving parts, cheap static hosting, CDN/TLS support, and easy teardown. Mention Amplify as an acceptable managed alternative if the user prefers Git-connected hosting.
- Verification artifacts: build output, deployed URL, health check result, CloudFront/S3 status or logs, teardown commands/plan, and evidence placeholders while the dedicated eval account is unavailable.
- Secret safety: commit only variable names, store paths, and placeholders; never commit real AWS keys, account secrets, `.env` values, or credentials.

## Workflow

1. Inspect stack, hosting constraints, existing pipelines, current authenticated access, and whether this is a new project needing provider selection.
2. For a new project without a chosen provider, research 3-5 viable hosting options for the specific stack and MVP/serviceability needs; present a concise recommendation brief and ask the user to choose before creating accounts or locking architecture.
3. After the user chooses a provider, prefer the configured primary Google account for provider signup/SSO/team ownership and choose a chat-first setup path that does not require the user to access the agent machine when avoidable.
4. If end-to-end devops access is missing, make one upfront access request covering repository/CI, deployment provider, secrets/environments, logs, monitoring, rollback, domains, and supporting services needed for this project. Use the easiest-path step-by-step instructions above.
5. Prefer CLI/API access for hosting/DNS/cloud providers; guide the user step by step through login, OAuth/device-code approval, collaborator access, or scoped API-key creation so the rest of the setup can be completed via chat.
6. Verify granted access immediately with CLI/API checks, then proceed without repeated permission prompts unless a new external system or stronger permission is genuinely required.
7. Add the smallest CI workflow that blocks broken code.
8. Choose a secret store before requesting keys, then close the store-to-consumer delivery path using API Key and Secret Store Management below. Include a reviewed nonprinting local/agent loader or equivalent CLI injection, CI/provider injection, and safe verification; commit only references/examples.
9. Configure separate staging and production environments, including separate secrets/env var namespaces and separate store paths/items.
10. Add deployment automation that auto-deploys staging after CI passes on the integration branch.
11. Add a safe production deployment path with an explicit approval/tag/manual trigger unless the user asks for fully automatic production deploys.
12. Document required secrets as names and store references/paths only; never commit secret values.
13. Create or update the per-project deployment and system monitoring runbook at `.projects/<project>/runbooks/deployment-and-monitoring.md`.
14. Validate `.projects/<project>/product/supported-device-interfaces.yaml`; require at least one test case and a current PASS/evidence row for every supported device interface against the exact release candidate, and block promotion/deployment/store submission when the gate is incomplete or failing.
15. Add default-branch CI monitoring that verifies all required workflows/checks on the exact HEAD SHA, creates/reuses one canonical issue for breakage, and begins bounded remediation immediately.
16. Add health checks, core backend latency telemetry and warning/critical production alerts, hosting-cost visibility, budget-alert expectations, and operational runbook details.
17. When asked to monitor all deployed services, discover every service/backend and set up a quiet every-five-minute watchdog that alerts only on issues, missing critical visibility, or useful recoveries.
18. Verify by running CI locally where possible, checking exact-head default-branch CI, checking staging deployment status, testing store-backed secret loading without printing values, confirming the supported-interface release gate, generating a safe latency test alert, proving watchdog healthy output is silent and failure output alerts, and confirming production deployment, alert routing/recovery, and cost-check sources are documented.

## Verification Checklist

- [ ] CI runs tests/build on pull requests.
- [ ] The current default-branch exact HEAD SHA has complete successful coverage from all required workflows/checks; older green runs or partial workflow success are not accepted.
- [ ] Broken default-branch CI creates or reuses one canonical issue with failed run/job URLs and immediately starts a non-duplicative bounded remediation path.
- [ ] Repository fixes use a dedicated isolated worktree and test-driven regression; transient reruns are bounded and never mask deterministic failures.
- [ ] Recovery is proven by the replacement run on the exact repaired/default-branch SHA before the incident is closed.
- [ ] For new projects, 3-5 viable hosting options were researched for the actual stack/product constraints and presented in a concise choice brief.
- [ ] The user chose a hosting provider, or an explicit reversible default/assumption was recorded before account creation or architecture lock-in.
- [ ] The hosting decision and rationale were recorded in the deployment/monitoring runbook or decision log.
- [ ] End-to-end devops access was checked upfront across repository/CI, deployment provider, secrets/environments, logs, monitoring, rollback, domains, and supporting services.
- [ ] If access was missing, the user received one easiest-path upfront access request broad enough to avoid repeated permission prompts during normal devops operations.
- [ ] Hosting/DNS/cloud provider setup uses CLI/API access when available, with step-by-step user guidance for login, OAuth/device-code approval, collaborator access, or scoped API-key creation.
- [ ] New provider accounts use the configured primary Google account for SSO/account ownership where practical.
- [ ] If user intervention was required, the instructions were condensed, phone/chat-friendly, and did not assume the user could access the agent machine.
- [ ] Granted access was verified with CLI/API checks before proceeding.
- [ ] The chosen provider is the easiest viable path for the user and product stage.
- [ ] Staging and production environments are configured or explicitly documented as required setup.
- [ ] Staging auto-deploys from the integration branch after CI passes.
- [ ] Production deploy is protected by manual approval, release tag, protected branch, or documented explicit command.
- [ ] `.projects/<project>/product/supported-device-interfaces.yaml` exists, parses, names the exact release candidate, and every supported interface has a test case plus current PASS evidence for that candidate.
- [ ] Promotion/deployment/store submission is blocked when that registry is missing, malformed, undecided, stale, failed, blocked, or incomplete.
- [ ] The secret lifecycle in API Key and Secret Store Management is closed: separate environment scopes, reference-only records/examples, authorized nonprinting delivery for each actual consumer, ownership and rotation/revocation. Access verification is evidenced or explicitly pending in a plan.
- [ ] Per-project deployment and system monitoring doc exists at `.projects/<project>/runbooks/deployment-and-monitoring.md` or an equivalent documented path.
- [ ] The deployment/monitoring doc includes environment inventory, deployment triggers, rollback, health checks, hosting cost/budget visibility, logs, dashboards/alerts, and operational procedures.
- [ ] Core production backend journeys expose p50/p95/p99 latency with volume/error context and owned warning/critical alert routing.
- [ ] Latency thresholds come from the product SLO/latency budget or a documented provisional baseline, include sustained windows plus minimum-traffic/synthetic safeguards, and were verified with a safe test alert and recovery evidence.
- [ ] Periodic system checkups include current hosting spend, projected run-rate, plan limits, resource-usage cost drivers, renewal/trial dates, and cost anomalies or missing-cost-visibility tasks.
- [ ] When all-service monitoring was requested, one plainly named five-minute watchdog was created; healthy output is empty, alerts are actionable/deduplicated, and simulated failure plus scheduler registration were verified.
- [ ] The monitoring runbook records the job ID/name, schedule, delivery, script/state paths, services, metric sources, thresholds, and pause/remove/run instructions.
- [ ] The documented deploy and recovery paths are reproducible; planned work is distinguished from verified execution.
