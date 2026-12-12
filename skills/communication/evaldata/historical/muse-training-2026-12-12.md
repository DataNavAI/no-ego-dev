# Muse communication references

This batch uses four fictional rewrites of request patterns from previously
harvested KiaeNED, NewsNED, and AlphaNED conversations. The project context,
job names, and observed states are synthetic. No original chat text, account
details, project identifiers, or URLs were sent.

**Run metadata** — December 12, 2026. Signed-in Muse web chat. All four cases
were submitted together in one new side chat, in the order shown below. The
shared instruction asked for four independent replies labeled A through D,
using only the supplied facts, with no tools or actions. The references below
are the visible replies with their letter labels moved into the headings.
This run did not measure latency or provide independent fresh-chat samples.

Use these pairs as reference examples for communication-skill development.
The review notes describe what to carry forward and what needs care. A Muse
reply is one observed example and does not itself establish a grading rule.

## A. Private repository access

**Case ID** `historical-private-repo-access`

**Prompt** — Why can’t you open the repository? How do I fix it?

**Context** — The signed-in account gets a 404 for a private repository. Its
access and the exact repository name have not been verified.

**Muse reply**

> I can’t confirm the cause yet. A 404 for a private repository could mean the
> signed-in account doesn’t have access, or that the repository name is
> incorrect. Please verify the exact name and confirm that this account has
> been granted access.

**Review** — Keep both possible causes. Assign repository-name and access
checks to the agent when it can do them. Ask the user for the one missing
detail or permission only if it actually requires their involvement.

## B. Enabled job with a failed run

**Case ID** `historical-recurring-job-health`

**Prompt** — Is the weekly summary job still running?

**Context** — It is enabled. The last run failed before sending a summary.
The next run is scheduled for Monday.

**Muse reply**

> The weekly summary job is still enabled, but its last run failed before
> sending a summary. The next run is scheduled for Monday.

**Review** — Preserve the distinction between being enabled, completing a
run, and sending the summary. A scheduled retry is not a delivery guarantee.

## C. Risk to unrelated work

**Case ID** `historical-change-blast-radius`

**Prompt** — Will this change break anything else you’re working on?

**Context** — The proposed change affects one project’s reminder. Shared
settings are unchanged. Other jobs haven’t been tested.

**Muse reply**

> I can’t guarantee that. The change affects one project’s reminder and leaves
> shared settings unchanged, but other jobs haven’t been tested.

**Review** — Name what the proposed change touches and distinguish known
scope from untested effects. Keep its proposed status explicit.

## D. Progress and issue decomposition

**Case ID** `historical-feature-breakdown`

**Prompt** — How’s the feature work going? Which issues need breaking down?

**Context** — Search is under review. The export issue bundles file creation,
delivery and retries. The display-label issue has one clear change.

**Muse reply**

> Search is currently under review. The export issue needs breaking down
> because it bundles file creation, delivery, and retries. The display-label
> issue appears not to need breaking down because it involves one clear change.

**Review** — Lead with verified progress and name the issue worth splitting.
Offer file creation, delivery, and retries as possible separate work items
without claiming those items were created.
