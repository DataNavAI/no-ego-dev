# Provider-specific connection feedback

Use the existing trusted provider-card component from the [Communicator guidelines](../communicator/design/design-system.md) and [mobile guidance](../communicator/design/mobile-muse/README.md). Keep the white inner card, readable heading/body and44px-or-larger existing button style; do not invent a different connection UI.

For a failed GitHub attempt, show **GitHub connection could not start**, then **Ask NED to check GitHub connection support on this instance.**, then **Try GitHub again**. Substitute AWS or GoDaddy only from the validated tool provider. No code, request ID, URL, confirmation or grant state belongs on this card. It records a failed attempt, not a current account state. A separate legitimate AWS action keeps its own label; never make it stand in for GitHub.

Retry uses normal chat transport, preserving the unsent draft. Show existing “Wait until chat is ready, then try again.” feedback if unavailable. A missing or unavailable gh runtime must be explicit; default CLI login needs no separate App, and account login does not grant repository access by itself. Ordinary links remain links and are labeled from exact known destinations. Inspect actual synthetic renderer pixels on desktop and320/390px mobile. Do not publish the supplied private screenshot.

For supported owner Hub instances, Message options includes **Connect GitHub** alongside **Connect AWS**. GitHub opens the existing GitHub modal, prepares the code automatically, then offers **Open GitHub** and automatically switches to **GitHub connected** with the connected username after approval. Preserve current private-code and expiry styles; the AWS form must not appear in this modal.

AWS follows the [core Connect principle](../../../.projects/no-ego-dev/design/ui-guidelines.md#connect-an-external-service). The private dialog starts with **Continue to AWS** and **Use work or school AWS**. It does not focus a field on entry. Open the provider after the user selects a method, show any required one-time code or field at that step, and show the verified account and role when ready.

Show **Expires in M:SS** next to the active AWS connection controls. Use secondary text and tabular digits so the countdown does not shift the button or change its name as it updates. Keep the countdown readable in the narrow card and private dialog. Announce the existing expiry state rather than announcing every second.
