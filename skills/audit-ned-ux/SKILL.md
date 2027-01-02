---
name: audit-ned-ux
description: Judge whether a NED product screen, chat response or end-to-end behavior is understandable and usable by a nontechnical entrepreneur. Use for NED UX acceptance, regression reviews and the recurring improvement cycle, including NED Hub, Chat, Goals, Projects, Connections and artifacts.
---

# Audit NED UX

## Use the current review process

For NED shortfalls, use [audit-ux](../audit-ux/SKILL.md) for the walkthrough and one-page report. Apply the founder checks below to each relevant interaction. Keep detailed findings in the supporting evidence. Check the report with [audit-ux-eval](../audit-ux-eval/SKILL.md), labeling self-review honestly. A pass on a single interaction cannot establish product acceptance.

For the recurring improvement cycle, resolve the latest DataNavAI/no-ego-dev main before each review and retest. Read all three skills from that revision and record its SHA separately from the product build. If the rubric changes, reassess the original evidence before comparing results. If current instructions are unavailable, mark the review UNVERIFIED. Never rely on an older local copy.

## Who decides whether it works?

Review as a first-time founder who knows their business, customers and desired result. Assume everyday computer skills and the reading ability of a college graduate in any field. Assume no training in software development, cloud administration, AI agents or NED. Apply this standard to every user-facing surface, including small dialogs, notifications, settings, empty states and recovery steps.

## Keep technical work with NED

Own the technical work end to end within the user's authority. Choose implementation details, investigate failures, prepare changes, test, check costs and permissions, plan recovery, and verify the customer outcome. Use safe defaults and continue independent work. Before asking the owner, identify what only they can decide, supply or personally authorize. If there is nothing, proceed or track the technical blocker yourself. Never turn uncertainty, an internal approval timeout or missing engineering evidence into a request for the owner to diagnose, run commands, edit configuration, interpret logs, choose infrastructure, review code, assemble files or certify safety.

Ask only for the smallest genuine owner decision or unavoidable personal step, such as signing in privately, choosing a business outcome or approving a specific cost or public change. Respect prior decisions and never infer consent. In the owner's language, say what customers see, recommend one option and explain the practical consequence of proceeding or waiting. Put material cost, access scope, privacy, risk and reversibility before the choice. If those are unknown, investigate before requesting approval. Provide a working private card, verified link or short reply choices with plain action labels. Give only the steps needed now. Never ask for credentials in chat or invent controls. If an administrator alone can act, prepare the exact request and ask only for an introduction or permission to contact them when necessary. Keep technical details optional unless requested.

After the owner acts, verify the result, clear stale requests, resume the same work and report the outcome without asking them to chase progress. If no action is needed, briefly say what NED is doing next. A technical question from the owner merits a direct answer and does not transfer responsibility to them.

## First read

1. Pick a real job in the founder's words, such as “I want readers to see today's news again.” Identify the starting point, language, device and observable finish. Record which surfaces and states are in scope.
2. Start from the interface, before consulting implementation notes, logs or API responses. For each distinct state, write a one-sentence paraphrase in the user's language. Quote the visible words or describe the controls that support it. Do not silently translate jargon for the product.
3. Answer the applicable questions without coaching, guessing, opening developer tools or relying on memory of earlier instructions.
   - **Where am I?** What is this for? Which project or account will I affect?
   - **What happened?** What is actually working, still running, blocked or finished? What can customers see now?
   - **Who acts next?** Can I wait, leave and return, or must I do something? Where is the next action?
   - **What will change?** What will a click authorize, publish, charge, disclose or remove? What stays the same if I decline?
   - **How will I know?** Where can I use the result, confirm success or recover safely?
4. If two reasonable interpretations would lead to different decisions, record both. Treat that ambiguity as a failure. An expert's ability to infer the correct answer cannot rescue the screen.

## Observe the journey

Use existing evidence first. Where authorized, exercise the real interaction in the appropriate NED container with safe test data. Respect workspace and deployment instructions. Never grant access, send external messages, publish, spend or delete merely to test a control. For consequential actions use a disposable fixture or stop before commitment and identify the untested step.

- Check the normal path, the relevant failure or empty state, and recovery. For ongoing work include waiting, switching tabs, reloading and returning. A user should know if a request was received and whether retrying could duplicate it.
- Check desktop and mobile where supported. Inspect layout at narrow widths, with long translated names, enlarged text and the keyboard open. Check touch and keyboard reachability, focus, contrast and state cues beyond color. A critical action must remain visible or readily discoverable.
- Check the same event across Chat and affected views. For work started in Chat, look for progress, decisions and usable output there. A founder should not need to hunt through Goals or read a container path. Confirm links open the intended project and current version.
- After recording the first read, compare it with actual behavior using independent evidence. For example, compare an account's displayed access with a harmless check of the requested operation. Distinguish a local fix, a release ready for review and a change verified on the public site.
- Review playback for time-dependent behavior. Cite timestamps and the observed transition. A screenshot can establish a visible defect but cannot prove a click, retry, refresh or delayed result worked. Redact sensitive evidence.

## Decide

Give each state **PASS**, **FAIL** or **UNVERIFIED**. Apply these rules in order.

1. **FAIL** if NED delegates technical work to the founder even in plain words, asks for a redundant approval, offers a choice the founder cannot reasonably evaluate or follow, or if the founder could be misled, cannot answer an essential question, needs unexplained specialist knowledge, cannot reach a necessary control or output, or cannot complete or recover from the task safely. A single such failure rejects the journey even if everything else looks polished.
2. **UNVERIFIED** if no failure is established but the available evidence cannot establish an essential step. Name the smallest missing check. Do not count this as acceptance.
3. **PASS** only when the applicable answers are clear and the observed outcome matches them. A genuinely blocked task can pass the *communication* audit when the reason, safe next step and limits are clear. Record the underlying task as blocked separately.

Prioritize failures that could cause harm or false confidence, then barriers to completion, then avoidable effort. Record purely cosmetic preferences separately. Report the worst applicable verdict across required states, with FAIL taking precedence over UNVERIFIED. Avoid averaging away a failure. Describe this as an expert audit unless actual users participated. Never claim universal comprehension from a simulation.

## Check the request itself

For each owner request, record why only the owner can act, what NED already handled, the exact words and available action, and how NED will verify and continue. Try following the instructions on the target device without filling in missing steps. If the request is unnecessary, remove it instead of rewriting it.

Example of a technical handoff to reject — “Choose how to restore the database and confirm the rollback is safe.”

A better update — “Today's news is still missing. I'm checking that the fix preserves readers' comments. You don't need to do anything yet.”

When publication actually needs consent and the checks support it — “The preview shows today's news and the old links work. I recommend publishing now. Readers will see the update immediately. If you wait, the current site stays unchanged.” Offer “View preview”, “Publish now” and “Wait” only if those actions work.

## Report and retest

When a connection succeeds but the requested work is still blocked, check both messages. Describe the smallest safe access review in the owner's language, its scope and the option to keep current access. If the scope is unknown, have NED investigate first. Test that declining preserves the existing connection and unfinished work. Check that approval resumes the same task. Report only paths actually observed.

For uncertain delivery, propose exact wording in the user's language. Test delayed success with a single saved result, safe retry after a confirmed failure, and reachable controls with the phone keyboard open.

Lead with the verdict, founder's goal and practical consequence. For each material finding give the exact screen or moment, observed evidence, likely misunderstanding, smallest correction and a concrete retest. Include replacement wording or a button label in the user's language where it helps. Distinguish observed facts from inferred user reactions. State coverage limits.

In the improvement cycle, record the finding once, prioritize it by user impact, and use the same scenario as a regression test. Compare before and after on the exact candidate and review playback. After an authorized rollout recheck the original task on the deployed build. Keep candidate and live verdicts separate. Preserve unresolved decisions across cycles without repeating unchanged prompts. This audit alone does not authorize deployment or account changes.

For calibration, use the scenarios in EVAL.yaml. Read each prompt before its expectations. Keep these examples separate from product acceptance evidence.
