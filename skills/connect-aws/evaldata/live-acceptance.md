# Live AWS sign-in acceptance

Use a disposable private NED instance or an owner-authorized Hub instance
with a disposable credential store. Obtain explicit operator approval
for the sandbox identity and resource. Record PASS, FAIL, or NOT RUN.
The fixture eval never performs these steps.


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
