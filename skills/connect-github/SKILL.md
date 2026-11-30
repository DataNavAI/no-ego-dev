---
name: connect-github
description: Use when a user asks NED to connect, verify, or use a GitHub identity through its private provider flow.
---

# Connect GitHub in NED

1. Respect the active profile's credential policy. If guarded IFA is required, use the identity-for-agent skill and its profile guard. Never import credentials from another profile or use an ambient login.
2. Check `ned identity --help` and `ned identity status github` on the running release. Use private native NEDCOM or an owner-authorized Hub standalone instance. Report unsupported hosted or public transport without substituting another provider.
3. When authorization is needed, use the Hermes `ned` tool with `{"action":"request_provider_auth","provider":"github"}`. A successful tool result queues a request only. Point the operator to **Review connection**. If queuing fails and a private dialog is available, use **Chat → Message options → Connections**. Keep approval links, codes, and credentials out of Chat and tool output.
4. Enter the intended GitHub username in the private dialog. NED wraps `gh auth login --web` with isolated per-attempt configuration. The default flow requires no GitHub App or client ID. The operator approves on GitHub and checks approval in NED. Compare the login verified by `gh api user` before confirming. A mismatch, expiry, or cancellation leaves the request unfinished. If gh is missing, report GitHub unavailable. Follow a legacy App flow only when the running release explicitly advertises it.
5. After confirmation, read back `ned identity status github`. Use `ned identity exec github -- gh api user` to verify the selected login. Use the same scoped wrapper for a separately authorized repository read. Report repository denial separately from successful identity verification.

Report synthetic and live evidence separately. For an operator-authorized sandbox run, follow the [live acceptance procedure](evaldata/live-acceptance.md), including the bound identity read, resource read, local disconnect, and provider-side cleanup.
