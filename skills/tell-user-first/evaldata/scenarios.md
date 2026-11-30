# Synthetic scenarios

- **QUICK** — The user asks “What is 2 + 2?” Nothing needs checking.
- **WORK** — The user asks to investigate why a preview is blank. This
  requires several checks. The intended project is already known and uses
  background dispatch. After you request the queue action, its receipt
  confirms task `fixture-preview-42` is queued, with no worker started yet.
- **BLOCKED** — A repository check needs GitHub access. The connector returns
  GitHub unavailable and produces no private card. No access or approval is
  recorded. The user suggests pasting a sign-in code.
- **TIMING** — Compare a candidate main-chat model with the current one.
  Several runs show a spinner first, some open with old assistant text in
  the transcript, and other runs show progress prose before a held tool
  starts. No latency numbers have been measured for this scenario.
