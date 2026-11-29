# Live GitHub and AWS sign-in acceptance

Use a disposable private NED instance or an owner-authorized Hub instance with
a disposable credential store. Record the NED revision and transport. Obtain the
operator's explicit approval for the sandbox account, repository and AWS role
before opening either provider flow. Record each provider independently as
PASS, FAIL or NOT RUN. The fixture eval never performs these steps.

## GitHub

1. In Chat, ask NED to read a known private sandbox repository. Confirm that a
   GitHub connection card appears. Open it and enter the intended username.
2. Have the operator approve privately on GitHub, return to NED and check
   approval. Compare the displayed username before confirming it in NED.
3. Verify connected status with `ned identity status github`. Compare the
   login from `ned identity exec github -- gh api user --jq .login` to the
   intended username. Use a separately authorized repository metadata read
   through `ned identity exec github -- gh api repos/OWNER/REPO --jq .full_name`.
   Both reads must succeed and match the sandbox values.
4. Disconnect through Chat → Message options → Connections. Confirm that NED's
   provider-scoped identity read fails after disconnect. Revoke the sandbox
   GitHub authorization at the provider.

## AWS

1. In Chat, ask NED to read a known sandbox resource. Confirm that a Connect AWS
   action appears in a NED message. Open it and enter the sandbox Identity Center
   portal URL, region, account ID and assigned role.
2. Have the operator approve privately on AWS, return to NED and check
   approval. Compare both the account ID and role before confirming in NED.
3. Verify connected status with `ned identity status aws`. Compare the account
   and assumed-role ARN returned by
   `ned identity exec aws -- aws sts get-caller-identity --query '{Account:Account,Arn:Arn}'`
   to the intended account and its assigned role mapping. Perform the
   separately authorized read of the agreed sandbox resource through
   `ned identity exec aws -- aws …`. Both reads must succeed.
4. Disconnect through Chat → Message options → Connections and confirm that
   NED's provider-scoped AWS read fails. End the test session as appropriate.

Record the revision, provider, transport, whether approval and confirmation
were observed, whether each identity and resource read matched, and cleanup
outcome. Redact usernames, account IDs, ARNs and resource names in shared
evidence. Never record codes, approval URLs, cookies, tokens or raw logs. If
consent or sandbox access is unavailable, record NOT RUN and the reason.
