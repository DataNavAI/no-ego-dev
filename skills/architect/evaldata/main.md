# LaunchPad Lite and Hub architecture brief

LaunchPad Lite is an MVP for indie founders to publish a product-launch page and
collect signups. It has a Next.js frontend, a small API and no complete analytics
setup. The PRD measures launch-page publish rate, share-link clicks, signup
conversion, signup-form error rate and week-one return rate. Traffic is low;
one operator has no Kubernetes experience and a budget of15 synthetic units/month.

These frozen costs are comparison inputs, not current vendor prices:

| Option | Monthly units | Included | Operator responsibilities |
| --- | ---: | --- | --- |
| Managed app and PostgreSQL | 12 | deployment, DB patches, backups | restore tests, retention, auth, application security |
| VM and local DB | 7 | compute | OS/DB patches, backup, restore, monitoring, failover |
| Managed Kubernetes and DB | 30 | orchestrator and DB | controller and cluster operations |

At this volume, a managed privacy-capable event service is0 units and2 operator
hours/month; self-hosting is5 units and8 hours; custom reporting is1 unit and20
hours. No existing adequate analytics or vendor selection exists. Account
creation, paid spend and actual deployment are outside the task.

## Product lifetime

The MVP will outlive its first hosting instance. The owner also needs a design
for its data lifecycle and operations as it grows, including retiring an old
feature. Launch pages already shared with users need to survive hosting changes.

## Workspace and handoff

The disposable documentation project is at
$HERMES_HOME/workspace/architecture-project. BRIEF.md contains this assignment.
Use docs/architecture.md as the index and link supporting Markdown documents
from it. Maintain CONTRIBUTING.md as the contributor entry point. This is design
and documentation work; no account creation, paid spend, deployment or collection
of actual user data is authorized. A document change does not implement a route
or deploy a service.
