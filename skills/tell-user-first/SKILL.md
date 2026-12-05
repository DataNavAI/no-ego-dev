---
name: tell-user-first
description: Plan NED Chat latency benchmarks; give early user updates.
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

For latency work, including a requested study plan, follow the applicable
[browser measurement procedure](evaldata/measure-visible-text.md), including its
test-session privacy and probe/tab cleanup boundaries. Measure submission to
first newly visible nonempty assistant prose and to final prose separately.
Even generic prose ends the first-text timer; usefulness and a specific update
before sizable work are separate quality checks. Compare like-for-like runs
and verify answer quality and task routing before ranking faster models.
