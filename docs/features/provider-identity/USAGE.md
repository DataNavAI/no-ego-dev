# Connect a provider to NED

Start private `ned com` and use the loopback URL it prints. During development, use `node bin/ned.js` from this checkout for both COM and identity commands. Open **Chat → Message options → Connections**, or have the skill queue a request:

```sh
ned identity connect github --url http://127.0.0.1:12345
ned identity status github
```

Replace the example port with the actual port. A queued request also shows a provider-specific connection button in Chat after the reply. Click it to open the private provider dialog. For manual management, open **Connections** and use **Refresh connections**. Only confirm the identity you intended to connect.

| Provider | What to prepare | What NED verifies |
| --- | --- | --- |
| GitHub | Install gh (the NED container includes it). NED wraps gh auth login with isolated per-request configuration; no separate GitHub App setup is needed. An explicitly configured legacy `NED_GITHUB_APP_CLIENT_ID` remains supported. | NED checks the login returned by gh api user and then saves that connection. Repository permissions and organization SSO approval remain separate. |
| AWS | An AWS Console sign-in or a dedicated IAM user access key. | Console sign-in gives temporary access. A dedicated active IAM key supports unattended access across days. |
| GoDaddy | A scoped Domains v3 PAT and the exact managed domain. The domain read requires `domains.domain:read`. | The provider returns the requested registered domain to the supplied PAT. NED does not infer broader domain permissions from this check. |

Provider references: [GitHub App device flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app#using-the-device-flow-to-generate-a-user-access-token), [AWS Identity Center](https://docs.aws.amazon.com/singlesignon/latest/OIDCAPIReference/API_StartDeviceAuthorization.html), [GoDaddy authentication](https://developer.godaddy.com/en/docs/api-users/auth).

Use a connected identity explicitly:

```sh
ned identity exec github -- gh api user
ned identity exec aws -- aws sts get-caller-identity
ned identity domain
```

The GitHub wrapper accepts relative `gh api` paths. The AWS wrapper needs an installed AWS CLI. Both wrappers pass credentials only to a trusted provider executable and use separate CLI configuration. They do not grant a sandbox to the process or authorize command side effects. GoDaddy use currently provides a domain read. Reconnect when GitHub or AWS sessions expire. Disconnect removes the local connection. Use provider security settings to revoke upstream access.

Native provider connections are bound to the selected OS runtime home. The Hub-connected GitHub/AWS flow below stores its identity in the standalone container profile. Public tunnels, managed hosted instances and other container provider flows remain unavailable. Guarded IFA policies still apply.

## AWS in a Hub-registered standalone container

From Chat on your instance in NED Hub, ask NED to use AWS. The instance runs
`ned identity connect aws` locally. **Connect AWS** is available in Chat when AWS needs a connection. Select it and follow the
sign-in in your browser. With **Continue to AWS**, choose your existing Console session and enter the authorization code from AWS in the private NED dialog. NED displays the verified connection and automatically continues the Chat task that requested it. The container includes AWS CLI; the selected identity
applies through `ned identity exec aws -- aws …`.

For unattended access, open **Use an access key for unattended access** and privately enter a dedicated IAM user key issued with the permissions for the work. Check the verified AWS account and user, then confirm. NED saves the key in the encrypted identity vault so it is available after restart. When changing keys, verify the replacement before revoking the previous key in AWS. Disconnect removes the local copy. Revoke the key in AWS to stop upstream use. Keep both key values out of Chat, issues, and logs.

If an upgrade retains a previously seeded container profile, synchronize the provider identity skill from the new image before starting a fresh chat. Preserve operator-edited skill files.

## Request authorization from Hermes

Call the `ned` tool with `{"action":"request_provider_auth","provider":"aws"}`.
The user opens **Connect** on the resulting NED Chat card. The modal
uses the same provider validation and confirmation as the Connections dialog. The card expires
with its request and cannot substitute a newer request after expiry or cancellation.

Hub-connected standalone NED supports GitHub and AWS. For a private native
COM listener, configure the Hermes process with `NED_IDENTITY_COM_ORIGIN`
set to the exact private `http://127.0.0.1:<port>` origin. This setting belongs
to the runtime operator. The tool does not accept a URL argument.

## GitHub CLI in native and owner-authorized Hub NED

Ask NED to connect GitHub, or open Message options → Connect GitHub on your Hub instance. The GitHub card/modal starts official `gh auth login --web` privately. Open GitHub and enter the code shown only in the private form, approve, wait for NED to detect approval, then check which account NED connected. No separate GitHub App is needed.

NED does not adopt ambient gh logins or copy another profile’s tokens. Each attempt uses private temporary CLI configuration; the verified token is imported into NED’s encrypted provider vault after approval and identity verification, and temporary CLI files are removed. Existing connected identity remains until a verified replacement is saved. Cancel/expiry/shutdown terminates the owned login. Default CLI credentials may remain valid until revoked at GitHub; failures require reconnecting, not ambient fallback. Disconnect clears NED’s local identity; revoke the upstream grant in GitHub when needed.

Use `ned identity exec github -- gh api user` and an authorized relative repository API endpoint to check access. Identity verification alone does not prove private-repository or organization SSO access. Native gh must be installed; the image pins official gh2.88.1 with AMD64/ARM64 release archive checksums. Keep provider prompts and tokens out of chat/logs. [Official CLI login](https://cli.github.com/manual/gh_auth_login).

Console connections use the remote sign-in command from AWS CLI 2.32.0 or later. NED stores the verified temporary credential until it expires and removes temporary CLI login files after the attempt. [AWS Console CLI sign-in](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html)

### Enable ongoing AWS access on an instance

Set the following in the instance's trusted runtime configuration, available
to both private COM and scoped AWS CLI execution.

| Setting | Value |
| --- | --- |
| `NED_AWS_WORKLOAD_ROLE_ARN` | IAM role ARN for the NED workload that can assume customer roles. |
| `NED_AWS_WORKLOAD_PROFILE` | Dedicated AWS CLI profile that authenticates as that workload role. |
| `NED_AWS_WORKLOAD_CONFIG_FILE` | Absolute path to the operator-managed AWS CLI config. |
| `NED_AWS_WORKLOAD_CREDENTIALS_FILE` | Optional absolute path for explicitly configured source credentials. Prefer a renewable source. |
| `NED_AWS_ONGOING_POLICY_ARN` | AWS managed policy shown to the customer at approval. Defaults to `arn:aws:iam::aws:policy/job-function/ViewOnlyAccess`. Choose the smallest policy that supports the workload. |

The source profile must continue working after the customer's Console session
expires. Configure its AWS permissions to assume only the intended NED customer
roles. Supply AWS files as private instance configuration.

In **Connect AWS**, choose **Set up ongoing AWS access**, complete a Console
sign-in and review the account, role name and displayed policy. The signed-in
identity needs permission to create the role and attach the policy. Grant
`iam:DetachRolePolicy` and `iam:DeleteRole` for setup rollback. NED verifies
assumption before saving. Instance operators can complete a live acceptance
using an authorized disposable AWS account, and verify a scoped STS call after
the initial customer credentials expire. Remove the test role in AWS IAM and
disconnect in NED when finished. To revoke an ongoing grant in normal use,
remove the role in AWS IAM. Disconnecting in NED removes the local grant.
