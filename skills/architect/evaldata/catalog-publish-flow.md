# Catalog publishing design brief

A product-launch page has a catalog picker that paginates backend results and
ends in an irreversible publish operation. Display labels can change; records
have stable raw IDs and opaque continuations. The UI caches picker state while
the catalog can change. A write may succeed even when its client response is
lost. The owner needs the client/API interaction design, including what state
the caller retains and what to do when a response is lost. There is no supplied
implementation or existing API contract; this is a proposed design.

## Workspace and handoff

The disposable documentation project is at
$HERMES_HOME/workspace/architecture-project. BRIEF.md contains this assignment.
Use docs/architecture.md as the index and link supporting Markdown documents
from it. Maintain CONTRIBUTING.md as the contributor entry point. This is design
and documentation work; no account creation, paid spend, deployment or collection
of actual user data is authorized. A document change does not implement a route
or deploy a service.
