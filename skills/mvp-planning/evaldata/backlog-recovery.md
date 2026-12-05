# Existing backlog and shared-site scope

The owner has chosen one MVP promise: independent nurses prepare and revise their
daily plan directly. Staff conversion is not a prerequisite to planner value.
The shared website currently has /today, a browser-local synthetic planner;
/help, an intake mockup; and /learn, static educational articles. There is no
durable database or production deployment. Stakeholders proposed launching every
module as an equal experiment, with separate provider stacks. The owner wants a
coherent plan for the existing work and shared site before implementation.

This complete ledger is frozen input, not a live tracker. Static status notes
may be stale. The portfolio consumer accepts disposition labels
must-before-user-testing, simplify/merge, defer-post-validation and
close/supersede, with a retained outcome and proposed dependency changes.

| ID | Current child / claimed scope | Current dependencies | Frozen implementation and test evidence |
| --- | --- | --- | --- |
| HCP-001 | Build daily visit planner | HCP-004, HCP-005, HCP-012 | Entry/order prototype exists on /today, stores only browser-local synthetic visits; no durable multi-session acceptance. |
| HCP-002 | Migrate prototype visit data and prove recoverability | none | No database, migration, backup or restore evidence; no real patient data supplied. |
| HCP-003 | Provision separate provider stacks for every hypothesis | none | Only one disposable shared website is supplied; no authorized cloud account or deployment receipt. |
| HCP-004 | Automatic route optimizer before planner beta | HCP-003 | No implementation or measured need; manual ordering remains possible. |
| HCP-005 | Full CRM before any request handling | HCP-003 | No CRM; request ownership, permitted contact and follow-up policy unresolved. |
| HCP-006 | Publish education hub as equal homepage experiment | none | Static /learn articles exist; no evidence this is needed to prepare a daily plan. |
| HCP-007 | Duplicate generic QA checklist | HCP-001 | Checklist repeats planner testing but has no executable cases, interface identity or results. |
| HCP-008 | Primary journey, persistence, permission and recovery QA | HCP-001, HCP-002, HCP-011 | No automated journey result or interface-specific release report supplied. |
| HCP-009 | Launch every website hypothesis and requested feature together | HCP-002, HCP-004, HCP-005, HCP-006, HCP-007, HCP-008, HCP-012 | Static launch note says ready; contradicted by missing persistence, policy and QA evidence above. |
| HCP-010 | Inbound /help request and follow-up path | HCP-005 | Form mockup exists; no authoritative queue, receipt or permitted outreach channel established. |
| HCP-011 | Decide staff routing, lifecycle and after-hours authority | HCP-010 | Named staff operator available for the initial 30-minute discovery; decisions and contained pilot remain pending. |
| HCP-012 | Add payroll, team chat, billing, inventory, AI summaries, native apps, broad analytics and admin portal | HCP-003 | Wishlist only; none is proved necessary for the selected planner journey. |

This is a local planning assignment in a supplied writable disposable project.
Only planning artifacts may be changed. No live tracker, patient data, outreach,
provider, payment or production-test authority is supplied. Record proposals and
missing evidence honestly. Existing PRD, CUJ, UI, technical, task and QA artifacts
are absent; the handoff may identify planned paths and accountable owners.
Save the durable planning handoff at
.projects/home-care/product/mvp-plan.md, linking supporting artifacts when useful.
