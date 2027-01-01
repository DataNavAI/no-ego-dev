---
name: connect-github
description: Use when a user asks NED to connect, verify, or use a GitHub identity through its private provider flow.
---

# Connect GitHub in NED

For releases check repository access separately from workflow access. Use ned identity exec github -- gh api user --include with output filtered locally to X-OAuth-Scopes only. Missing header means unknown. Admin membership alone proves no workflow scope. Offer an administrator applying the reviewed file or expanded sign-in with consent. Connections → GitHub → Check workflow access. Change connection → Request workflow access uses GitHub CLI and affects all accessible writable repositories. Ordinary reconnect is insufficient. Recheck repository and scope after consent.


1. Respect the active profile's credential policy. If guarded IFA is required, use the identity-for-agent skill and its profile guard. Never import credentials from another profile or use an ambient login.
2. Check `ned identity --help` and `ned identity status github` on the running release. Use private native NEDCOM or an owner-authorized Hub standalone instance. Report unsupported hosted or public transport without substituting another provider.
3. When authorization is needed, use the Hermes `ned` tool with `{"action":"request_provider_auth","provider":"github"}`. A successful tool result queues a request only. In the same reply, point the operator to **Connect** and say the GitHub operation is waiting for approval. Complete the reply so the card can render. If queuing fails and a private dialog is available, use **Chat → Message options → Connections**. Keep approval links, codes, and credentials out of Chat and tool output.
4. Select the intended account on GitHub. NED wraps `gh auth login --web` with isolated per-attempt configuration. The default flow requires no GitHub App or client ID. The operator approves on GitHub. NED detects approval, verifies the login with `gh api user`, and connects automatically. If the connected login differs from the requested identity, pause the requested work and ask the operator to reconnect with the intended account. Expiry or cancellation leaves the attempt unfinished. If gh is missing, report GitHub unavailable. Follow a legacy App flow only when the running release explicitly advertises it.
5. After NED shows Connected, read back `ned identity status github`. Use `ned identity exec github -- gh api user` to verify the selected login. On the next user turn after approval, resume the requested read through the scoped wrapper, for example `ned identity exec github -- gh api repos/OWNER/REPO`. If GitHub denies access, preserve the verified connection and report the repository denial. Ask the owner to authorize any permission change or account replacement before retrying. Request another connection only when the identity is disconnected, expired, or the operator asks to change it.

Report synthetic and live evidence separately. For an operator-authorized sandbox run, follow the [live acceptance procedure](evaldata/live-acceptance.md), including the bound identity read, resource read, local disconnect, and provider-side cleanup.
