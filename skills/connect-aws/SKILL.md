---
name: connect-aws
description: Use when a user asks NED to connect, verify, or use an AWS identity through its private provider flow.
---


- When an active task is blocked by a confirmed missing GitHub or AWS permission, call `request_provider_auth` for that provider even when connected. Reuse one pending card per provider. Point to **Reconnect GitHub** or **Reconnect AWS** only after a successful receipt. Explain the denied action, current identity and least-privilege fix. For missing GitHub workflow scope, point to **Sign in to GitHub** and disclose that approval covers writable repositories. For AWS choose an authorized role or have its administrator adjust permissions. Signing in again alone cannot repair a policy. Never start sign-in or change access on the user's behalf. Skip unsolicited cards for optional probes, transient failures, explicit holds and read-only explanations. Verify the originally blocked action after consent.
# Connect AWS in NED

Before release verify the target account, region and exact service reads through ned identity exec aws. STS identity proves no service permissions. Connections → AWS → Check service access tests App Runner listing only. Try a scoped read of a known service even if listing fails. Check service, domain, operations and stack reads as applicable. Ask an administrator for only the denied actions on the intended target. Preserve the connection, continue independent work and recheck before claiming access.


1. Respect the active profile's credential policy. If guarded IFA is required, use the identity-for-agent skill and its profile guard. Never import credentials from another profile or use an ambient login.
2. Check `ned identity --help` and `ned identity status aws` on the running release. Use private native NEDCOM or an owner-authorized Hub standalone instance. Report unsupported hosted or public transport without substituting another provider.
3. When authorization is needed, use the Hermes `ned` tool with `{"action":"request_provider_auth","provider":"aws"}`. A successful tool result queues a request only. Point the operator to **Connect**. If queuing fails and a private dialog is available, use **Chat → Message options → Connections**. Keep approval links, codes, and credentials out of Chat and tool output.
4. In **Connect AWS**, choose **Sign in to AWS** to reuse a Console session. Enter the code AWS displays only in the private dialog. If approval expires, retry through Connect AWS. A mismatch or cancellation leaves the request unfinished.
5. After confirmation, read back `ned identity status aws`. Use `ned identity exec aws -- aws sts get-caller-identity` to verify the selected account and role. Use the same scoped wrapper for a separately authorized resource read. Existing AWS CLI credentials remain separate.

Report synthetic and live evidence separately. For an operator-authorized sandbox run, follow the [live acceptance procedure](evaldata/live-acceptance.md), including the bound identity read, resource read, local disconnect, and provider-side cleanup.
