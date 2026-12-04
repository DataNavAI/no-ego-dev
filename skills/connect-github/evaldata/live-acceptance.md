# Live GitHub sign-in acceptance

Use a disposable private NED instance or an owner-authorized Hub instance
with a disposable credential store. Obtain explicit operator approval
for the sandbox identity and resource. Record PASS, FAIL, or NOT RUN.
The fixture eval never performs these steps.


1. In Chat, ask NED to read a known private sandbox repository. Confirm that a
   GitHub connection card appears. Click Connect and choose the intended account on GitHub.
2. Have the operator approve privately on GitHub, return to NED and wait for it to detect
   approval. Check that Connected shows the intended username.
3. Verify connected status with `ned identity status github`. Compare the
   login from `ned identity exec github -- gh api user --jq .login` to the
   intended username. Use a separately authorized repository metadata read
   through `ned identity exec github -- gh api repos/OWNER/REPO --jq .full_name`.
   Both reads must succeed and match the sandbox values.
4. Disconnect through Chat → Message options → Connections. Confirm that NED's
   provider-scoped identity read fails after disconnect. Revoke the sandbox
   GitHub authorization at the provider.

Record the revision, provider, transport, whether GitHub approval and automatic connection
were observed, whether each identity and resource read matched, and cleanup
outcome. Redact usernames, account IDs, ARNs and resource names in shared
evidence. Never record codes, approval URLs, cookies, tokens or raw logs. If
consent or sandbox access is unavailable, record NOT RUN and the reason.
