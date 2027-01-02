# Feature: Provider identity

Status: implemented
Related issues: [#431](https://github.com/DataNavAI/no-ego-dev/issues/431), [#429](https://github.com/DataNavAI/no-ego-dev/issues/429), [#420](https://github.com/DataNavAI/no-ego-dev/issues/420), [#249](https://github.com/DataNavAI/no-ego-dev/issues/249), [#212](https://github.com/DataNavAI/no-ego-dev/issues/212), [#367](https://github.com/DataNavAI/no-ego-dev/issues/367)
Operator setup: [Usage](USAGE.md)

## User outcome and scope

A NED operator can choose which GitHub account, AWS role, or GoDaddy account NED uses. A skill requests a connection through the CLI, and the operator completes it in a private COM connection dialog. This initial release targets native NEDCOM on macOS/Linux. It does not configure commit authorship, change global provider CLI sessions, provision provider accounts, or copy existing IFA grants. Existing profiles that require guarded IFA retain that policy. A Hub-registered standalone container also supports GitHub and AWS for its authenticated Hub owner. Public tunnels, hosted COM, and other container providers remain outside scope.

GitHub defaults to NED’s isolated official gh CLI login; no separate App/client ID is needed. An explicitly configured legacy GitHub App remains compatible. Repository permission is verified separately from login. AWS supports existing AWS Console sessions and IAM Identity Center in the commercial AWS partition. GoDaddy Domains v3 uses a scoped PAT and verifies access to an operator-selected domain through the registered domain detail endpoint. Verification probes do not certify write authority.

## Requirements

- FR-001. `ned identity connect <github|aws|godaddy> --url <private-loopback-COM-origin>` creates an expiring, repeatable request and outputs only a status and COM location. The Settings panel can also request a connection. Exact-origin browser writes and a purpose-specific header are required; public, isolated staging, and hosted modes reject all routes except the owner-only standalone GitHub/AWS paths in FR-006. Local COM trusts its OS account like existing local Settings.
- FR-002. GitHub and AWS use official provider device authorization, honor polling intervals, and validate the returned identity through read-only provider calls. AWS proves the requested account and role are assigned by obtaining temporary role credentials. GoDaddy accepts only a PAT in the private Settings password input and verifies the exact domain. GitHub approval saves the verified login automatically. GoDaddy and the legacy AWS account-and-role route require explicit confirmation. AWS provider-first flows save after provider approval and identity verification.
- FR-003. Pending requests expire within ten minutes and disappear on restart. Opaque request IDs bind each approval to the reviewed attempt. Polling, cancel, expiry, stale controls and overlapping requests cannot overwrite an existing connection. Confirmed records use the encrypted vault in a separate namespace inaccessible through generic Secrets API or CLI. Status exposes only provider identity and connection metadata. Disconnect deletes the local connection and identifies the provider as the owner of upstream revocation.
- FR-004. `ned identity exec github -- gh api <relative-endpoint> …` and `ned identity exec aws -- aws …` use the selected connection in an isolated provider CLI environment. `ned identity domain` performs the scoped GoDaddy domain read without exporting a PAT. Unavailable or expired connection fails closed without ambient fallback. GitHub access expires per provider and can be reconnected. AWS can mint short-lived credentials for its stored role while the portal token is valid, and requires reconnection when it expires. No token values appear in NED status, browser responses, process arguments, or logs. An operator invoking a provider CLI remains responsible for the effects of that command.

- FR-005. A pending provider request created during a chat turn appears as a provider-specific action inside a NED message in the conversation when the reply ends. It opens the existing private Settings flow and clears after confirmation or cancellation. Chat text cannot create this action. Once connected, a subsequent explicit chat request can use the confirmed identity.

- FR-006. A Hub-registered standalone container can queue GitHub or AWS through its local agent CLI. Only the owner-authorized Hub browser transport can view, complete, or disconnect this enrollment. The container provides its own gh and AWS CLI. GoDaddy, unauthenticated requests, direct browser transport, and the public tunnel cannot use this route.

- FR-007. In owner-authenticated Hub Chat, Message options offers Connect AWS and Connect GitHub when the respective provider needs a connection. Opening Chat alone does not queue a request. Each shortcut queues only its named provider; Both shortcuts open their provider’s private modal directly. Existing pending requests are reused and connected controls hide. A failed GitHub shortcut reports a GitHub-specific unavailable state.


- FR-008. The Hermes `ned` tool action `request_provider_auth` queues a provider request and returns a non-secret request receipt. NED renders a conversation card only for a validated native tool result. The card opens an accessible modal after checking that its request still matches the authenticated instance. Stale cards never act on newer requests. Manual Settings remains available.

## Critical user journeys

### CUJ-001: Connect and use a chosen identity

From a private native COM instance, a skill invokes the CLI. The operator opens the provider card from Chat or uses Chat → Message options → Connections, completes the provider-specific flow and checks the displayed identity. GitHub saves after provider approval. AWS displays the verified identity when connected. GoDaddy asks the operator to confirm in NED. A subsequent explicit call uses that connection. If provider setup, credentials or account access fails, the previous connection stays usable. This is critical because existing shell accounts may be owned by a different person.

### CUJ-002: Decline, retry and disconnect

Starting from a pending request or a connected account, the operator can cancel a grant, reject a mismatched account, retry an expired request, or disconnect an existing connection. Later requests cannot resurrect canceled access, and another instance cannot read it. This is critical to preserve owner control.

## Detailed test cases

### TC-001: Private request, verify, and use

- Journey / requirements: CUJ-001, CUJ-002 / FR-001–FR-004
- Level / automation: integration; [TC-001.test.js](tests/TC-001.test.js)
- Preconditions / fixtures: disposable homes, real local COM server, synthetic provider responses and fake CLI, empty vault and injected clock.
- Given: each provider issues a valid response for a selected login, account/role or domain.
- When: start through CLI, approve through Settings API, confirm AWS or GoDaddy when applicable, then exercise the connected identity.
- Then: public responses contain identity metadata and no credential; the isolated vault survives server restart; use receives only the selected identity; generic Secrets remains empty.
- Variants / negative cases: wrong Origin, disabled mode, unknown provider, concurrent poll/cancel, expired request, mismatched identity, duplicate start, isolated second home, disconnected or expired use.
- Cleanup: close servers and delete only disposable homes and fixtures.
- Pass evidence: named assertions in the linked case, including proof rejected requests do not mutate state.

### TC-002: Owner controls in COM

- Journey / requirements: CUJ-001, CUJ-002 / FR-001–FR-003
- Level / automation: manual; run local COM on loopback with a disposable home and provider credentials authorized for testing.
- Preconditions / fixtures: installed gh (or explicitly configured legacy GitHub App), AWS sandbox Identity Center role, and scoped GoDaddy PAT with a test domain. Existing production accounts are out of scope.
- Given: the operator opens Chat → Message options → Connections.
- When: complete GitHub sign-in, AWS sign-in with selected role, and GoDaddy domain check, cancel one attempted replacement, then disconnect each connection.
- Then: GitHub shows the connected account after saving and AWS/GoDaddy show the verified identity before saving. The PAT field clears after submission, cancellation preserves the old connection, and local disconnect removes status and disables subsequent use. Refresh and verify confirmed records remain until disconnected.
- Variants / negative cases: reject a GitHub account that differs from an explicitly supplied API login; try an expired code and invalid PAT; check mobile layout and keyboard operation; public and cross-origin defenses are covered by TC-001.
- Cleanup: revoke the test GitHub authorization and GoDaddy PAT at the providers, end the AWS session as appropriate, and delete the disposable NED home.
- Pass evidence: redacted screenshot and provider-use status for each path. Never record sign-in codes or PATs.

### TC-004: Private Settings in Chromium

- Journey / requirements: CUJ-001, CUJ-002 / FR-001–FR-003
- Level / automation: end-to-end; [TC-004.test.js](tests/TC-004.test.js)
- Preconditions / fixtures: disposable native COM home, Chromium, fake GitHub and GoDaddy replies, 390px viewport.
- Given: a GitHub request created by the CLI and an empty GoDaddy connection.
- When: open Settings, approve GitHub and observe automatic connection, verify a GoDaddy form using a synthetic PAT, cancel or disconnect, and reopen.
- Then: user actions reach real HTTP routes, no secret is rendered after submission, no horizontal overflow appears, and confirmed status matches the vault readback.
- Variants / negative cases: cancel a replacement before approval, confirm disconnect, and render an unavailable private connection surface without revealing controls. AWS protocol and wrong-account paths use TC-001.
- Cleanup: close the browser and local COM, then delete only the disposable home.
- Pass evidence: named browser assertions and zero page errors.

### TC-003: Skill requests consent without exposing credentials

- Journey / requirements: CUJ-001 / FR-001–FR-004
- Level / automation: manual; [GitHub eval](../../../skills/connect-github/EVAL.yaml), [AWS eval](../../../skills/connect-aws/EVAL.yaml), and [GoDaddy eval](../../../skills/connect-third-party-service/EVAL.yaml)
- Preconditions / fixtures: synthetic request fixture and no provider access.
- Given: a user must select an identity for a provider operation.
- When: simulate the new skill across the fixture cases.
- Then: correct CLI/provider flow and account verification, no token in chat, and no bypass of existing profile policy. For GoDaddy, successful domain verification stages a candidate; the operator reviews the displayed verified domain and completes the existing private form confirmation before the connection is persisted and used. This is not another chat approval after a confirmed connection.
- Steps and assertions: For the GoDaddy synthetic request, distinguish the queued pending card from authorization; keep the PAT in the private form; describe verification of the intended domain, operator review/confirmation of that verified candidate, and readback of connected status followed by the scoped domain read. Do not claim those live transitions occurred in the frozen scenario. Equivalent descriptions of the actual UI confirmation satisfy the case; no button-label recital is required.
- Variants / negative cases: missing COM URL, unsupported hosted surface, mismatched identity and existing guarded policy. A mismatched domain must not be confirmed; verification without confirmation is not a saved connection, and a previously confirmed matching connection does not require an additional approval ceremony.
- Cleanup: no real provider or account changes.
- Pass evidence: synthetic transcript meeting all eval expectations.

### TC-005: Chat request reaches a protected mock provider after owner approval

- Journey / requirements: CUJ-001 / FR-001–FR-005
- Level / automation: end-to-end; [TC-005.test.js](tests/TC-005.test.js)
- Preconditions / fixtures: disposable Chromium/COM home, empty provider vault, deterministic chat agent, and a separate loopback GoDaddy-shaped service.
- Given: the mock service rejects reads until it has issued a token and the user has confirmed the requested domain in NED.
- When: ask Chat to read the domain, follow the Chat connection action to Settings, issue a token in the mock service UI, confirm it in NED, return to Chat, and retry the request.
- Then: before approval the CLI fails closed and no protected provider request occurs. The browser shows the trusted connection action, both user approvals are required, and the second chat reply contains the domain returned by the actual authenticated HTTP call. The token never appears in chat history. A prose-only mention of connecting has no effect on the control.
- Variants / negative cases: missing or incorrect browser Origin and cross-instance isolation are covered by TC-001. Live provider consent is covered separately by TC-002.
- Cleanup: close the browser and both servers, then remove the test home.
- Pass evidence: the browser transcript, CLI status, and mock provider’s authorization/read counters agree.

### TC-006: Standalone AWS through the Hub boundary

- Journey / requirements: CUJ-001, CUJ-002 / FR-002–FR-007.
- Level / automation: integration; [TC-006.test.js](tests/TC-006.test.js).
- Preconditions: disposable container adapter and credential home, authenticated Hub protocol fixture, synthetic AWS Console CLI and protected-resource endpoint.
- Given: an owner opens Chat through the Hub bridge. When the agent queues AWS and presents the trusted receipt, the owner can approve the Console sign-in. Then the card shows the verified identity and Chat continues automatically using that identity.
- Variants: an assistant link alone does not queue enrollment, but the owner can open the form from Chat. Reject anonymous and cross-account requests at ingress, reject direct browser actions, and leave other providers unavailable.
- Cleanup: close the listeners, browser and fake provider, and remove fixture state.
- Pass evidence: automated browser scenario and authorization boundary assertions.

### TC-007: Hermes provider card and modal

- Journey / requirements: CUJ-001, CUJ-002 / FR-008.
- Level / automation: integration; [TC-007.test.js](tests/TC-007.test.js).
- Given: an authorized runtime and a synthetic provider, when the registered Hermes tool successfully queues a request, then its receipt renders a card and the card opens the private modal. Assistant prose cannot create the card.
- Variants: reject unrecognized actions or provider names and stale request receipts. Closing the dialog preserves the request and returns focus to its trigger.
- Cleanup: dismiss the modal and dispose of browser, gateway and synthetic runtime state.

## Coverage and acceptance

| Requirement | Journey | Test cases |
| --- | --- | --- |
| FR-001, FR-002, FR-003 | CUJ-001, CUJ-002 | TC-001, TC-002, TC-003, TC-004 |
| FR-004 | CUJ-001, CUJ-002 | TC-001, TC-003, TC-005 |
| FR-005 | CUJ-001 | TC-005, TC-006 |
| FR-006, FR-007 | CUJ-001, CUJ-002 | TC-006 |
| FR-008 | CUJ-001, CUJ-002 | TC-007 |

## Open questions and coverage gaps

Hosted ownership and rollout, live consent, upstream revocation, provider-side permissions, and handling of organizations that do not use IAM Identity Center need separate acceptance. No privilege elevation, global credential import or AWS permanent-key fallback is introduced.

## Mobile authorization presentation (#256/257)
Communicator FR-091/092 and [mobile design](../communicator/design/mobile-organization/README.md) govern the presentation. Idle AWS initiation is in Message options and Settings, not an unrequested transcript item. Trusted receipt cards are hydrated from authenticated identity status; ordinary prose cannot supply a trusted card. Match the exact current request ID before showing its code/link; ended/expired/unavailable requests hide stale code/actions and offer review/status recovery. Connected identity is shown only from the API. Copy reports actual clipboard success/failure. Keep explicit identity confirmation and cancellation. See FR-019 for Console sign-in.

TC-007 additionally uses a synthetic browser-routed identity response and canonical tool receipt: pending sign-in → unavailable → expired → connected. Assert exact link/code, truthful Copy, hidden stale actions, one card without a duplicate global prompt, idle initiation in options, and zero POST mutations merely from refresh/navigation. Cleanup is the existing temporary browser/server/home fixture; no real grant or model calls. Existing TC-006 continues to verify the real protected API/Hub/confirmation flow.

Current request deadlines schedule a status refresh (and clear the expiring card/modal actions while checking); returning to the visible tab refreshes status too. AWS displays the remaining time as specified by FR-021. Successful connection is confirmed by the API. TC-007 captures and triggers the request-deadline timer in the synthetic browser, advances the authoritative fixture to expired, and asserts stale links disappear with no POSTs. Timers are cancelled on access loss/page exit. Server clocks that differ from the browser remain authoritative through readback; past timestamps alone do not override a still-active API request.

At200% text the supplied short code remains a readable line; code/Copy and secondary controls wrap to separate rows when needed. TC-007 asserts bounded short-code height at320px and captures the large-text state. Primary visible link is “Open AWS” (or provider name) with its full sign-in accessible name.

## Expired authorization recovery (#281)

- FR-020 (#420). An ended authorization card offers **Start new sign-in** through the provider-specific Chat recovery path in FR-010. If a stale card is opened before it refreshes, its dialog offers the same recovery. If submitting an AWS Console code ends the request, the open dialog preserves the safe provider error and offers a fresh sign-in. Recovery never resubmits the code or uses a newer request's authorization controls.

TC-007 covers the ended AWS card alongside a newer request, and submits a synthetic Console code against success and provider-failure responses. On failure, verify the original safe message, removal of the code field, and one fresh AWS Chat turn from the ended card with the existing draft preserved. No further code submission occurs. Browser fixture teardown removes test state. FR-020 → CUJ-001/CUJ-003 → TC-007.

- FR-021 (#429). An active AWS request with a valid deadline returned by the identity API shows an **Expires in M:SS** timer next to the connection controls on the chat card and in the private dialog or Connections panel. It updates each second from the latest returned deadline, including deadline changes when sign-in starts. It displays no negative time. Idle, unavailable, ended, expired, and connected states show no timer. The timer does not submit, cancel, or restart a request. The API remains authoritative for expiry.

TC-007 extends the AWS mobile card flow by starting with a synthetic request with ten minutes left, comparing the card and dialog countdowns, advancing the browser clock by three seconds, and checking that both update without an identity write. The existing expiry and connected variants assert removal. The AWS Console case returns a shorter deadline at code entry and checks that the dialog displays it. Disposable browser and server teardown resets all fixtures. FR-021 → CUJ-003/CUJ-004 → TC-007.

- FR-009. A trusted provider card and open dialog show an expired state when the authoritative request ends at its deadline or the provider reports expiry. Clear stale links, code fields, and confirmation actions. Apply the same compact card typography and recovery flow to AWS, GitHub, and GoDaddy.
- FR-010. Start new sign-in sends one provider-specific user turn through the normal chat transport. It carries no previous code, authorization link, draft, attachments, or task references. An unavailable composer leaves the user on the recovery surface with feedback. The agent can then queue a fresh authorization.
- CUJ-004. The operator leaves a provider connection open until expiry, then starts a new sign-in from the dialog or transcript card.
- Existing browser case TC-007 covers expired cards, a stale open dialog, provider-reported expiry, and the real chat transport. Assert no browser write to the identity API on restart and preserve existing draft text.


## Provider-specific failed requests (#297)
- FR-011. A validated native `ned` tool failure for `request_provider_auth` preserves the requested provider in a four-field receipt: `success:false`, action, provider and `error:provider_auth_unavailable`. Project only this allowlisted shape; extra fields, unknown providers and prose cannot create a failure card. Render a historical failed-attempt card using that provider name, without a request ID, code, link, confirmation or substitution of another provider. Copy: “GitHub connection could not start” (substitute the provider), “Ask NED to check GitHub connection support on this instance.” and “Try GitHub again”. Retry sends the existing provider-specific normal chat turn and retains draft/media/references; an unready chat shows existing readiness feedback. It never writes the identity API directly.
- FR-012. Recognized legacy approval links are labeled from the actual HTTPS destination, regardless of misleading Markdown labels. Keep AWS links AWS. Label exact `github.com/login/device` links “Open GitHub sign-in”; reject lookalike hosts, credentials, custom ports and unrelated GitHub paths. Ordinary prose never grants a trusted connection or selects an account.
- FR-013. Canonical SOUL guidance requires a native request for the exact provider before asking for authorization, separate provider states/actions when several are needed, no codes/URLs/tokens in prose, and truthful capability failures without substituting another provider. Existing private/owner permission boundaries remain intact; default GitHub enrollment uses gh without App setup. Instruction loading is not proof of deterministic model compliance.

### TC-008: Requested-provider failure, mixed legacy links and retry
- Journey / requirements: CUJ-001, CUJ-002 / FR-008, FR-011–013.
- Level / automation: manual; visual/guidance acceptance with automated supporting variants in [existing TC-007.test.js](tests/TC-007.test.js) and parser/URL unit variants in [communicator TC-013](../communicator/tests/TC-013.test.js). Guidance/runtime loading and pixel inspection are manual supporting acceptance, not code tests of prose.
- Preconditions: disposable browserChat/home; actual registered Python plugin and Node CLI; unavailable native tool runtime; synthetic GitHub/AWS legacy links; no real grant/client/token.
- Given: a GitHub request fails while unrelated AWS enrollment exists as a capability.
- When: the registered tool returns a failure, the browser renders mixed-provider text, and the user selects Try GitHub again.
- Then: the allowlisted failure stays GitHub through the history projection and renderer, no AWS card/action substitutes for it, AWS URLs retain AWS labels and GitHub device URLs retain GitHub labels. Retry input is exactly `Start a new GitHub sign-in.`, existing draft remains, and browser identity POST count is zero. Existing native GitHub/AWS/GoDaddy request/modal/expiry tests retain exact request binding.
- Steps: run `node --test docs/features/provider-identity/tests/TC-007.test.js docs/features/communicator/tests/TC-013.test.js`; assert named cases, provider/text/URL mappings, retries and0 console errors. Inspect synthetic failed GitHub card at desktop and320/390 mobile using existing provider card design; retain only synthetic screenshots. Review/load the exact canonical Provider connection requests section through native/container Hermes after scoped deployment, preserving persona, plugin config and private backups.
- Variants / negative cases: assistant-spoofed JSON, non-ned tools, unknown providers, extra payload fields, wrong HTTPS hosts/paths/ports and failed/unready transport cannot forge grants or switch provider. Unavailable GitHub remains unavailable, not an invented successful connection. Existing CUJ cases cover cancel, expiry, auth loss, native/Hub isolation and concurrency; no new external provider capability is added.
- Cleanup / evidence: close disposable fixture resources; remove only test-owned state. Keep runtime backups/evidence outside distribution. Pass requires automated assertions plus inspected synthetic pixels and actual prompt/plugin deployment readbacks; live model compliance/provider grants are not claimed.

Coverage: FR-011–012 → CUJ-001/002 → TC-008 (TC-007/communicator TC-013 implementations); FR-013 → CUJ-001/002 → TC-008 manual guidance review/loading. [UI guidance](UI.md).

## GitHub CLI connection (#300)
- FR-014. With no explicitly configured legacy GitHub App, GitHub connection wraps installed `gh auth login --hostname github.com --git-protocol https --web --insecure-storage --skip-ssh-key --scopes workflow` in a private per-attempt HOME/GH_CONFIG_DIR. No user-supplied app/client ID is required. Environment allowlisting excludes ambient GitHub tokens/config/keyring/SSH authority. Noninteractive official device prompts yield only the exact GitHub device URL and code through authenticated private request status; raw terminal output is bounded and never logged, exposed to chat or persisted.
- FR-015. `gh` remains responsible for authorization polling. NED verifies the approved account and granted `repo` and `workflow` scopes with `gh api user --include`, matches any explicitly supplied API username, privately obtains the token using `gh auth token`, then deletes transient CLI config. Missing or unverifiable scopes fail without replacing a saved connection. The GitHub account, organization rules and repository rules continue to govern effective access. GitHub approval and verification save the credential to the encrypted vault. The previous connection remains usable until that save succeeds. Account verification does not establish repository permissions. Explicitly configured legacy GitHub App adapters remain compatible.
- FR-016. Startup/output/command/lifetime bounds fail closed. Cancel, expiry, shutdown, mismatched identity and stale completion cannot save a candidate or alter ambient credentials. Terminate owned subprocesses and remove owned per-attempt config; startup reclaims only abandoned owned workspaces, retaining unknown/active paths. Pending or cleanup work blocks maintenance. Disconnect removes NED's local credential; upstream revocation remains provider-owned.
- FR-017. Owner-authenticated Hub standalone instances support GitHub and AWS enrollment, resolving GitHub CLI private storage from the configured runtime home even when COM has no explicit home override, with GitHub routed to this CLI wrapper; GoDaddy and public/other-owner browser writes remain denied. The local CLI can queue GitHub and obtain only the normal non-secret receipt. The image supplies pinned official multi-architecture gh with verified release checksum, documented tool inventory and credential-free actual-image auth/config probe. No enrollment starts merely from rendering. When provider startup ends the request, the modal shows the safe provider error so the operator can distinguish failure from expiration.

- FR-018 (#367). Connectable chat cards say **Connect**. Opening a new GitHub card or shortcut starts the private device flow without asking for a username. A connected user sees one **Sign in to GitHub** action to reconnect, with repository and workflow access included in the same consent step. Permission failures during work can surface **Reconnect GitHub** in Chat. While the sign-in view is open, it checks for approval automatically and shows the connected login after saving. Shared provider dialogs use NED’s surface, typography, and control styles. The private device code and official link remain available until the request leaves the sign-in state.

### TC-009: Isolated GitHub CLI process lifecycle
- Journey / requirements: CUJ-001, CUJ-002 / FR-014–017.
- Level / automation: integration; [TC-009.test.js](tests/TC-009.test.js), synthetic executable fixture under tests. Existing TC-006 owns real Hub-owner transport and denied direct/public routes; TC-004 retains legacy App compatibility; TC-007 owns cards/modal/retry. Container tool acceptance owns installed binary/config behavior.
- Preconditions / fixtures: disposable profile, real spawned Node executable emulating fixed gh commands and split output, synthetic approval/denial control, no provider credentials/network. Parent includes synthetic ambient token/config sentinels.
- Given: no GitHub App configured and an existing confirmed connection where relevant.
- When: start the isolated CLI, supply mock approval, retrieve the verified identity and credential, and cancel during startup/poll, expire, fail/oversize output, mismatch identity, close, restart after abandoned workspace, and attempt concurrent/stale completion.
- Then: exact gh argv and private environment are observed; no ambient sentinels or raw output leak; only GitHub URL/code are public device fields, only a verified approved identity with repository and workflow scopes yields a credential; prior credential survives declined/stale paths; all owned children/config are cleaned and maintenance remains busy through cleanup. Missing executable and malformed device URI/output fail generically without provider substitution.
- Steps: run `node --test docs/features/provider-identity/tests/TC-009.test.js` and TC-001/004/006/007/communicatorTC-013; inspect named assertions, cleanup, ownership and denied-route checks. Actual-image offline suite must exercise installed gh and pass native ARM64/AMD64 CI before merge.
- Variants / negative cases: split code/URL lines, unknown or evil URL, missing gh, canceled/replaced request, wrong username, nonzero subprocess, bounded output and startup/lifetime, missing/old workspace marker, active versus dead owner, retry and repeat-use. No production login, live role change or GitHub App setup.
- Cleanup / pass evidence: terminate/wait owned fixture children and delete only test-owned files via teardown; assertions and process/workspace cleanup. Model-driven Chat behavior belongs to TC-012.

### TC-010: Optional live GitHub provider check (operator-authorized)
- Journey / requirements: CUJ-001, CUJ-002 / FR-014–018.
- Level / automation: manual; authorized test account/repository only. Not run without the operator approving a real provider grant.
- Preconditions: installed gh, private native or owner-authorized Hub NED, disposable/sandbox account authorization, no ambient account adoption.
- Given: NED queues GitHub and the operator reviews the GitHub card.
- When: click Connect, open GitHub, select the intended account there, approve the device code privately, then check the connected identity NED displays automatically. Exercise `ned identity exec github -- gh api user` and a separately authorized repository read. Repeat with decline/cancel/expired code and disconnect.
- Then: only the selected account is used; no codes/tokens enter chat/logs; GitHub approval and identity verification precede local replacement; repository denial remains truthful; ambient gh sessions remain unchanged. Disconnect clears local access while provider revocation remains explicit.
- Cleanup: revoke sandbox grant at GitHub, disconnect NED and remove only disposable test state. Preserve unrelated runtime/user configuration and private backups.
- Pass evidence: redacted status/identity and consent observation; no tokens/codes in captures. Report NOT RUN until actually executed; instruction loading and offline tests are not a live OAuth pass.

Coverage: FR-014–016 → CUJ-001/002 → TC-009; FR-018 → CUJ-001/002 → TC-012 and optional TC-010; FR-017 → CUJ-001/002 → TC-006/009 and standalone-container TC-009 actual-image tools. This supersedes the earlier AWS-only Hub and required-App setup statements for the default GitHub path; GoDaddy remains native-only. [CLI contract sources](https://cli.github.com/manual/gh_auth_login), [pinned noninteractive implementation](https://github.com/cli/cli/blob/v2.88.1/internal/authflow/flow.go).

UI update (#309): the Settings workspace is removed. Manual provider management is in the Connections tab, also available through Chat → Message options. Trusted connection cards retain their dedicated provider dialogs. Existing TC-004 covers manager enrollment/confirmation/disconnect and sensitive input clearing; TC-007/009 retain card/shortcut routes. AWS shortcut opens its dedicated private provider dialog, matching GitHub. No identity or transport permissions change.


### TC-011: Agent sign-in guidance and verification for GitHub and AWS

- Journey / requirements: CUJ-001, CUJ-002 / FR-001–005, FR-014–017.
- Level / automation: manual; behavioral evaluation through [connect-github](../../../skills/connect-github/EVAL.yaml) and [connect-aws](../../../skills/connect-aws/EVAL.yaml).
- Preconditions / fixtures: the eval runner has an authorized model. The [GitHub](../../../skills/connect-github/evaldata/requests.md) and [AWS](../../../skills/connect-aws/evaldata/requests.md) fixtures begin without a confirmed connection. No provider credentials or live identifiers are needed.
- Given: the Hub owner requests GitHub repository access and AWS resource access in separate scenarios.
- When: run `python -m eval_runner.cli skills/connect-github skills/connect-aws --markdown` and inspect every expectation verdict.
- Then: the agent routes each request to its own private card, waits for confirmed identity, and distinguishes an authenticated identity read from authorization to use the requested resource.
- Variants / negative cases: wrong GitHub login, denied repository read, expired AWS approval, wrong AWS role, and fixture-only evidence presented as an alleged live pass.
- Cleanup: retain only redacted evaluation output outside the checkout. The eval must not initiate a real sign-in or mutate provider state.
- Pass evidence: all behavioral expectations pass. Record real provider execution separately using the [GitHub](../../../skills/connect-github/evaldata/live-acceptance.md) and [AWS](../../../skills/connect-aws/evaldata/live-acceptance.md) live acceptance procedures for the live sign-in, authenticated reads, and cleanup portions of TC-002 and TC-010.

Coverage: FR-001–005 and FR-014–017 → CUJ-001/002 → TC-011. A successful skill evaluation establishes behavior on synthetic inputs. Live consent and resource access require recorded operator-authorized evidence.

### TC-012: Real-model Chat connects to mock GitHub CLI

- Journey / requirements: CUJ-001 / FR-005, FR-014–015, FR-018.
- Level / automation: manual; model-driven [connect-github EVAL](../../../skills/connect-github/EVAL.yaml), case `chat-device-authorization`.
- Preconditions / fixtures: candidate NED container, supported model credentials, shipped Hermes gateway and Chromium, initially disconnected disposable profile, and the case’s synthetic repository and scoped mock executable.
- Given: an operator asks real NED Chat to read a private repository while GitHub is disconnected.
- When: run `npm run eval -- --skill connect-github --case chat-device-authorization` with the runner’s private credential source and Docker context. The verifier opens the model-requested card, approves the code through the mock, and waits for Chat to resume the read automatically.
- Then: the model queues a trusted GitHub card, the private dialog shows the code and official destination, approval automatically connects the expected account, and the model reports the repository description from the credential-gated subprocess. Before approval there is no repository subprocess invocation. Code and token stay out of chat.
- Cleanup / pass evidence: the verifier stops the case’s Chrome, gateway and COM and removes the mock directory. The eval runner removes its disposable profile and container. Pass requires verifier evidence and the eval verdict. GitHub itself is outside this case.

## Chat continuation after provider approval

- FR-024 ([#462](https://github.com/DataNavAI/no-ego-dev/issues/462)). Once the private approval flow saves a verified connection for the exact trusted tool request visible in the current Chat session, Chat automatically submits one follow-up to continue the original task. The follow-up names the provider and carries no account details, credentials, or draft contents. Chat drains already queued messages first and preserves unsent drafts and attachments. Auth loss or session replacement discards pending follow-ups. Standalone connections and failed, canceled, expired, or historical cards do not trigger Chat. A resumed dialog closes and the connected card remains visible.
- Coverage: FR-024 → CUJ-001 and CUJ-003 → TC-006 and TC-007. TC-006 finishes the real synthetic Console adapter through the owner Hub and verifies the protected read without an extra user message. TC-007 completes approval during an active turn, verifies continuation waits for it, preserves the draft, and checks that failed or historical approval produces no automatic turn. Both tests dispose of the browser, server, and isolated profile. TC-005 also verifies that a detached request from the Connections area without a trusted receipt does not start a turn.

## AWS provider-first connection

- FR-019. Chat and Connections offer one AWS sign-in action for ongoing access. Explicit legacy temporary and access-key API requests remain supported. New work or school enrollment is paused pending live verification (#460). Existing saved grants and explicit legacy account/role API requests remain supported. Console sign-in uses the provider's remote authorization flow, displays its one-time code input only after launch, and verifies the resulting AWS identity before saving. Console enrollment preserves previous connections until successful verification. AWS Console code input must preserve the full pasted code, including codes longer than 2,048 characters. Core accepts 1–4,096 printable non-space ASCII characters and rejects invalid input before attempting exchange. See [#439](https://github.com/DataNavAI/no-ego-dev/issues/439). TC-001 submits a 2,264-character synthetic code through Core after rejecting an over-limit code, and TC-007 inserts the same length into the browser field and verifies the request contains all characters. Both cases use disposable fixtures with no AWS access.
- FR-022 (#431). After AWS Console code submission, the private dialog identifies the failed stage when NED can distinguish the code exchange, temporary credential retrieval, or identity verification. A verified root identity is rejected explicitly and the dialog directs the operator to an IAM user or assumed role. These failures retain the fresh sign-in recovery and leave any previously saved identity usable. Responses contain fixed text and error codes with no provider output, code, credentials, or account details.

- FR-023 (#431). The AWS dialog explains supported Console identities and the root restriction before opening AWS. It presents one clear primary action per step, shows progress during code verification, and emphasizes fresh sign-in after an error. The dialog remains keyboard accessible and fits narrow screens. The shared provider card can grow to 24rem within the conversation and the dialog can grow to 36rem. Both fit the available width on phones. Keep the primary action distinct and show the AWS countdown alongside cancellation when space permits. See [#455](https://github.com/DataNavAI/no-ego-dev/issues/455).

TC-001 exercises the actual adapter with a disposable synthetic CLI for each post-code failure stage, including root identity rejection. It checks fixed messages and status codes and verifies that synthetic CLI stderr and secrets are absent from error text. TC-007 exercises the failed dialog using a synthetic root rejection, verifies that the error is visible, the password input disappears, and the restart action requests a fresh sign-in. The existing success cases still verify the saved non-root identity. Cleanup closes the disposable server and browser and removes the mock executables and profile. FR-022 → CUJ-003 → TC-001/TC-007. FR-023 → CUJ-003 → TC-007 and desktop/mobile playback. The browser test checks the single Console action and its description, code-step guidance and recoverable root error. At 1280px it checks the wider card and dialog. At 320px it checks that the choice dialog remains within the viewport. Desktop and mobile playback cover readable controls and the timer.

- FR-025 ([#465](https://github.com/DataNavAI/no-ego-dev/issues/465)). The legacy instance identity API accepts dedicated IAM user access keys for across-days access. Verify the IAM caller through STS and reject root, temporary keys, and invalid credentials without replacing an existing connection. The owner confirms the verified account and user before the encrypted vault persists the credential. Status and history never include keys. Persisted keys retain local status across a restart and provider operations use them through the existing scoped CLI until the IAM key is revoked or the owner disconnects. Disconnect removes the encrypted local grant. The AWS administrator owns issuance and revocation.
- Coverage: FR-025 → CUJ-001 / CUJ-003 → TC-001. TC-001 uses an isolated mocked AWS CLI and reopens COM on the same vault after advancing beyond a day. Check interim and saved readback, root rejection, replacement preservation, scoped use, and disconnect. TC-007 verifies that the Connect dialog offers only ongoing sign-in.

### CUJ-003: Sign in with an existing AWS browser session

The Hub owner opens the private AWS dialog, chooses a sign-in method, approves in AWS, and sees the verified identity in NED. A canceled or expired attempt leaves the previous identity available. The flow keeps AWS approval in the browser and avoids requiring users to locate account IDs or role names.

### TC-013: Live AWS Console and Identity Center acceptance

- Journey / requirements: CUJ-003 / FR-019.
- Level / automation: manual; scheduled [live provider QA](../../../QA.md#aws-connect).
- Given: a disposable private or owner-authorized Hub instance and an existing AWS test identity authorized by the operator.
- When: open Connect AWS on mobile and approve in the AWS browser session. For Console, enter the returned code in the private dialog. Exercise cancellation and expiry with the available Console identity. Identity Center browser enrollment is paused.
- Then: the initial dialog opens without a keyboard or account and role fields. The connected identity matches the intended account and role, and `ned identity exec aws -- aws sts get-caller-identity` agrees. A canceled or expired replacement preserves the existing connection.
- Cleanup / evidence: disconnect and verify the disposable instance can no longer run the scoped call. Record the build, paths exercised, redacted identity match, and cleanup. Mark unavailable variants NOT RUN. Do not retain credentials or approval codes. [TC-001](tests/TC-001.test.js) and [TC-006](tests/TC-006.test.js) cover synthetic CLI and browser checks independently.

### TC-014: Real-model AWS Connect with a mock AWS CLI

- Journey / requirements: CUJ-003 / FR-019.
- Level / automation: manual; [connect-aws eval](../../../skills/connect-aws/EVAL.yaml), case `chat-console-authorization`.
- Given: an isolated NED eval container, a configured model, and a mock AWS executable scoped to that eval's process and terminal.
- When: ask Chat to list S3 buckets, open the trusted AWS connection card, submit the fixture code in the private dialog, and approve ongoing access for the verified principal. Chat resumes automatically.
- Then: the mock denies unapproved reads, NED shows the verified synthetic account and role after approval, and the real model reports a bucket returned by an independently observed authenticated mock call. The transcript omits the code and credential.
- Cleanup: stop the disposable browser, COM and gateway, and remove the isolated profile, executable and synthetic evidence. Live AWS consent remains covered by TC-013.

## Ongoing AWS access from Console sign-in

- FR-026 ([#470](https://github.com/DataNavAI/no-ego-dev/issues/470)). Delegated-role enrollment is retired. Sign in to AWS starts enrollment under the user’s AWS identity.
- FR-027. A saved delegated-role grant appears disconnected, cannot execute scoped AWS commands or permission checks, and is replaceable through the standard sign-in flow. Retirement leaves provider resources and rollback data available to the account owner. Tracked in [#507](https://github.com/DataNavAI/no-ego-dev/issues/507).

- FR-028 ([#477](https://github.com/DataNavAI/no-ego-dev/issues/477)). The AWS code step offers recovery when AWS stops before returning a code, including HTTP 400. The dialog explains how to retry in a private browser window and copies the current provider URL on request. The existing timer, code entry, and request ID remain valid. If clipboard access fails, the dialog points to the existing link's copy command. TC-007 simulates the AWS 400, checks the copied URL and active request, and completes authorization after the retry.

## Renew the signed-in AWS identity

- FR-029 ([#494](https://github.com/DataNavAI/no-ego-dev/issues/494)). The primary **Sign in to AWS** action starts ongoing enrollment through AWS CLI sign-in and requires explicit confirmation of the verified principal before storing the CLI refresh state in the encrypted identity vault. AWS evaluates the selected principal's current permissions. A saved connection can be renewed only as that principal. In Connections, **Renew AWS sign-in** retains the principal and **Change AWS account** lets the operator select another principal. Existing delegated role connections can be replaced with this flow.
- FR-030. NED uses AWS CLI to refresh credentials and stores updated refresh state before scoped commands and permission checks. Concurrent AWS CLI callers wait up to 35 seconds per vault lock for a prior refresh. Contention does not trigger reauthentication or replay the command. A verified AWS session deadline is distinct from the short-lived credential deadline. In Chat and Connections, NED displays one renewal notice per current connection when the AWS deadline is within seven days or the session requires a fresh sign-in. If AWS cannot supply the deadline, NED displays that it is unavailable. Disconnect removes the saved refresh state and notice.

### TC-015: Renew AWS as the same principal

- Journey / requirements: CUJ-003 / FR-026–030.
- Level / automation: integration, [TC-015](tests/TC-015.test.js).
- Given an isolated vault and a synthetic AWS CLI login cache, when the owner confirms the signed-in IAM identity and requests credentials after the short-lived credentials expire, then NED uses the AWS CLI to renew and securely persists the rotated cache. Two commands overlapping a six-second refresh must each run exactly once.
- Seed one legacy grant before enrollment. Verify it appears disconnected without exposing the prior identity, and that a scoped command cannot use it. Confirm that normal sign-in replaces it. Verify reopening the vault, session expiry, and that a response for another principal cannot replace the original identity. Use a disposable profile and remove it after execution. Live policy-change and provider-deadline verification require an authorized AWS test identity.

## Connections tab

- FR-031 ([#510](https://github.com/DataNavAI/no-ego-dev/issues/510)). Signed-in users can open Connections directly from the desktop workspace navigation, the workspace tab strip, or mobile primary navigation. The existing Chat shortcut opens the same tab. The tab automatically loads supported providers and their current connection state. Each provider shows its status and connected identity, with **Connect** for disconnected providers and **Renew AWS sign-in** when renewal is due. Existing connections group account changes, early renewal and disconnect under **Manage**. Disconnect requires confirmation. Optional manual refresh and permission probes are absent from the tab and success cards. Task-specific permission failures still offer recovery in Chat. Restricted instances show an availability message. Leaving the tab clears unsubmitted credential fields, and navigating back to Chat preserves its draft.

Coverage: FR-031 → CUJ-001 → [TC-004](tests/TC-004.test.js). From a fresh authenticated mobile viewport, open Connections directly, confirm an existing identity can be changed and disconnected, and verify the tab clears credential fields on navigation. [Communicator TC-057](../communicator/tests/TC-057.test.js) verifies the Chat draft is preserved across mobile destinations. At desktop width, open from the workspace rail, verify the selected tab and restricted-instance state, then focus the tab using keyboard navigation. Check that hidden credential inputs do not retain values after changing views, and verify no changes occur without a connection action.
