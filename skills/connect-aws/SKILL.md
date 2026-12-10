---
name: connect-aws
description: Use when a user asks NED to connect, verify, or use an AWS identity through its private provider flow.
---

# Connect AWS in NED

1. Respect the active profile's credential policy. If guarded IFA is required, use the identity-for-agent skill and its profile guard. Never import credentials from another profile or use an ambient login.
2. Check `ned identity --help` and `ned identity status aws` on the running release. Use private native NEDCOM or an owner-authorized Hub standalone instance. Report unsupported hosted or public transport without substituting another provider.
3. When authorization is needed, use the Hermes `ned` tool with `{"action":"request_provider_auth","provider":"aws"}`. A successful tool result queues a request only. Point the operator to **Connect**. If queuing fails and a private dialog is available, use **Chat → Message options → Connections**. Keep approval links, codes, and credentials out of Chat and tool output.
4. In **Connect AWS**, choose **Continue to AWS** to reuse a Console session. Enter the code AWS displays only in the private dialog. For **Use work or school AWS**, reuse the saved portal or enter the portal details if asked, approve in AWS, and choose the intended account and role if there is more than one. If approval expires, retry through Connect AWS. A mismatch or cancellation leaves the request unfinished.
5. After confirmation, read back `ned identity status aws`. Use `ned identity exec aws -- aws sts get-caller-identity` to verify the selected account and role. Use the same scoped wrapper for a separately authorized resource read. Existing AWS CLI credentials remain separate.

Report synthetic and live evidence separately. For an operator-authorized sandbox run, follow the [live acceptance procedure](evaldata/live-acceptance.md), including the bound identity read, resource read, local disconnect, and provider-side cleanup.
