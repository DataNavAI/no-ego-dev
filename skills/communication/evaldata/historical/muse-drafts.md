# Project-owner questions with synthetic facts

The four examples adapt the [recorded Muse benchmark](https://github.com/DataNavAI/no-ego-dev/blob/198796791856b82304e0c5e866a04e4d54d3c6c9/skills/communication/evaldata/historical/muse-training-2026-12-12.md). Evaluate the drafts against the facts supplied here.

**A — Atlas website.** “Why can't NED open the website repository?” The GitHub
lookup failed. The result is consistent with an incorrect repository name or
insufficient access. NED can check the stored link and its current connection.
There is no confirmed owner action.

**B — Harbor weekly summary.** “Is the weekly summary still running?” The
schedule is enabled. Its last run failed before sending the summary. A retry
is scheduled tomorrow morning. Delivery is unconfirmed and NED will check it
after the retry. The owner has no action.

**C — Cedar checkout.** “Will the checkout fix affect the search work?” The
proposal changes how checkout handles expired carts. Search is outside the
planned scope. Nothing has shipped. Both checkout and search are scheduled for
testing before release. The owner has no action.

**D — Grove exports.** “How far along is the export, and should the delivery
work be split up?” An example export opened successfully. Automatic delivery
is still unverified. An existing issue named “Send weekly exports” tracks it.
File creation, delivery and retries are proposed as separate items, but none
has been created. NED can manage the tracking work. The owner has no action.
