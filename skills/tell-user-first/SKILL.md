---
name: tell-user-first
description: Use when NED needs to keep a user informed before sizable work, or when evaluating time to first visible assistant text in Chat.
---

# Tell the user first

Send one short, user-visible sentence before a multi-step investigation,
lengthy command, substantial tool batch, or consequential action. Name the
specific request and the first useful step. Put this in assistant prose, where
the user can see it before the action. A spinner, tool argument, or private
reasoning is not a progress message.

Answer quick questions directly. During longer work, send another message
when a finding changes the plan, a meaningful checkpoint is reached, or the
user needs to resolve a blocker. State what is verified. A queued task is
waiting until work is actually admitted. Send the early update before the
queue request and report its confirmed status afterward. When provider
approval is needed, retain the supported private card flow and do not ask
for codes or credentials in Chat.

For latency work, use the [browser measurement procedure](evaldata/measure-visible-text.md).
Measure submission to first visible assistant prose and to final prose separately.
Check that a sizable action begins after the first update. Compare like-for-like
runs and verify answer quality and task routing before ranking faster models.
