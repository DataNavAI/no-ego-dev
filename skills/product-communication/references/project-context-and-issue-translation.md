# Project Context and Issue Translation

## Failure pattern

A technically accurate progress note can still be unusable when it lists internal findings without naming the active project or explaining their consequences.

Reported anti-example:

> I’ve consolidated six material findings into one correction set. A focused remediation worker is adding regression coverage first, then fixing fallback validity, hostile undo history, max-mistake safety, elapsed-time accounting, board separators, dialog focus containment, disabled contrast, and the false-green smoke gaps.

The user had requested a Sudoku implementation and deployment. The message did not identify Sudoku, deployment readiness, user-visible impact, the next product checkpoint, or whether any action was required.

## Decision procedure

Before mentioning a new issue:

1. Recover the active project and requested outcome from the current conversation or verified project state.
2. Determine whether the issue’s relationship to that outcome is verified.
3. If verified, describe the observable behavior or delivery risk in words the recipient already uses. Restating the technical label, even with “problem” or “unsafe,” does not explain its effect.
4. If unverified, state that the relationship is under investigation; never infer a plausible product impact from an internal label alone.
5. Group related findings by consequence instead of preserving internal taxonomy. First map every material source finding to an impact or explicit uncertainty; after grouping, check that none disappeared. Similar labels can affect different behaviors or different ways of accessing the product. Do not replace these distinct consequences with a vague umbrella category.
6. End with the current response, next product checkpoint, and exact human-action boundary.

## Group without losing coverage

For example, a billing review may identify both incorrect totals and invoices that a screen reader cannot read. “Billing quality issues” loses both consequences; “customers may receive wrong totals, and screen-reader users cannot read the invoice” keeps the two distinct impacts in one compact sentence. A source label such as “cache invalidation” may instead mean that people keep seeing old information; use that observable consequence when evidence supports it. The same audit applies to any source findings: grouping is organization, not permission to drop an affected behavior or audience.

When the source provides an internal label without enough evidence to establish its effect, say that its product impact is still being investigated. Do not fill the gap with an invented symptom. Raw technical detail may move to an appendix; material product impact or uncertainty belongs in the status itself.

## Pre-send checks

- Does the first sentence name the project and requested outcome?
- Can the user tell whether the requested result is ready?
- Does every new matter have discovery, relationship, consequence, response, and action context?
- Were internal labels translated or omitted without dropping any material user consequence?
- Is uncertainty explicit where the relationship is not verified?
- Is the next checkpoint a product checkpoint rather than a worker/process event?
