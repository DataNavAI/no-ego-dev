---
name: connect-third-party-service
description: Use when a user asks NED to connect or use a GoDaddy Domains identity.
---

# Connect GoDaddy Domains in NED

GitHub and AWS use the dedicated connect-github and connect-aws skills.

1. Respect the active profile's credential policy and use guarded IFA when required. GoDaddy authorization is available in private native NEDCOM.
2. Check `ned identity --help` and `ned identity status godaddy` on the running release. Ask for the intended domain if it is unclear.
3. Queue the private form with the Hermes `ned` tool and payload `{"action":"request_provider_auth","provider":"godaddy"}`. Ask the user to open **Review connection**. If available, use **Chat → Message options → Connections** as the manual fallback.
4. The operator creates a scoped Domains v3 PAT and enters it with the domain in the private form. Keep the PAT out of chat and tool output. Verify domain access and confirm before using the identity.
5. Read back status and use `ned identity domain` for the authorized read. Report unsupported transport or unavailable credentials without using ambient credentials or substituting another provider.
