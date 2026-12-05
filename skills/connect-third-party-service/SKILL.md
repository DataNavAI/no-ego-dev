---
name: connect-third-party-service
description: Use when a user asks NED to connect or use a GoDaddy Domains identity.
---

# Connect GoDaddy Domains in NED

GitHub and AWS use the dedicated connect-github and connect-aws skills.

1. Respect the active profile's credential policy and use guarded IFA when required. GoDaddy authorization is available in private native NEDCOM.
2. Check `ned identity --help` and `ned identity status godaddy` on the running release. Ask for the intended domain if it is unclear.
3. Queue the private form with the Hermes `ned` tool and payload `{"action":"request_provider_auth","provider":"godaddy"}`. Ask the user to open **Connect**. If available, use **Chat → Message options → Connections** as the manual fallback.
4. The operator creates a scoped Domains v3 PAT and enters it with the intended domain in the private form. Keep the PAT out of chat and tool output. **Verify domain access** stages a candidate; the operator checks the displayed verified domain and chooses **Confirm connection** to save that identity. A wrong domain must not be confirmed. This is the existing private form consent step, not an additional chat approval after a connection is confirmed.
5. Read back connected status and its intended domain, then use `ned identity domain` for the authorized read. Pending verification alone is not a saved connection. Report unsupported transport or unavailable credentials without using ambient credentials or substituting another provider.
