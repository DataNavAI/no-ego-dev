# Work on a task and recover safely

The [task-management specification](../../../docs/features/task-management/SPEC.md) governs these focused feature journeys. They do not substitute for the core production journey plan.

| Journey | Actor and starting context | Actions and success outcome |
| --- | --- | --- |
| CUJ-003 · Claim and complete work | A worker has an open task in a project. | The worker claims it, sees the claim attributed to them, completes it and can read back the completed state. |
| CUJ-008 · Recover safely from an invalid action | A worker encounters a denied or malformed task action. | The action is refused with an actionable error. A fresh read shows the same durable task state and owner until an authorized action succeeds. |
