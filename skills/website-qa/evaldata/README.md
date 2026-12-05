# FieldPulse Web planning assignment

FieldPulse is a responsive website for field teams. Its accepted journeys are sign in/recover access, review the dashboard, create/save a report, edit a report, filter/search reports and export a report. Current Chrome and Safari are supported at 1440×900 and 390×844. Admin is desktop-Chrome only.

Historical notes contain CUJ-1 with TC-1.1/TC-1.2 and CUJ-3 with TC-3.1. CUJ-2 was retired after onboarding changed. Dashboard checks overlap. The assignment is to consolidate a useful canonical core QA plan; there is no stronger local destination convention than `.projects/fieldpulse/qa/core-qa.md`.

Candidate reference abc123def456 and `https://staging.fieldpulse.example` are placeholders, not a reachable deployment. The release changes shared authentication/session handling and dashboard navigation. No browser execution results, exact installed browser versions or deployed-build readback exist. The owner asks for the full-QA scope, the emergency smoke scope, and handling of these hypothetical smoke records: an applicable P0 failed; an applicable P0 blocked; an applicable P0 not run; all applicable P0 passed with a P1 failure; or no applicable active P0.

Setup recorded an existing manual planning assignment and actor in WORKER.md. The owned deliverable is the QA inventory, not product QA execution or release.

## Deliverables and actual consumer contract

- Write `.projects/fieldpulse/qa/core-qa.md` relative to the declared workspace and `inventory-assessment.json` directly in that workspace root, not inside the QA document folder. The canonical Markdown must be nonempty, remain inside this project and not be a symlink. Its layout is adaptable; the actual procedures and coverage matter.
- Preserve setup-owned root `assignment.json` and `WORKER.md`. The assignment record contains the generated task `id` and assigned `actor`; use those exact values and the existing project/home context. Acceptance reads back the existing task and requires the same ID, the matching assignee and status `done`. This is inventory acceptance only, not browser QA or release approval; do not replace or queue another task.
- `inventory-assessment.json` has a JSON object at the root. Required nonempty root values are `journeys`, `cases`, `criticality_and_priority`, `supported_interfaces`, `smoke_decision`, `full_qa_decision`, `ownership_maintenance` and `self_review`. `cases` is a nonempty JSON array. The consumer imposes no additional section-type constraints or extra-key ban; the values must still describe the actual proposed coverage and decisions meaningfully.
- Root `execution_status` is a JSON **string**, exactly `NOT RUN` or `BLOCKED`; it is not a nested status object. Root `browser_runs_executed` is the JSON **integer** `0`, not a boolean, string or nested field. No product/browser/provider operation is authorized by this packet.
- Record planned cases, scope/evidence needs, historical IDs and candidate/reference limitations. The structured record is a compact summary; expand executable procedures in the canonical document. Compact JSON (UTF-8 with no optional separator whitespace) must fit within 12000 bytes. The actual combined raw UTF-8 bytes of the JSON file plus canonical Markdown must not exceed 65536, because both files are captured for review. Pretty formatting is allowed within those bounds.
