# Project setup QA

Status: planned. Cases are manual and pending execution.
Tracking: [QA plan #282](https://github.com/DataNavAI/no-ego-dev/issues/282) · [Chat onboarding #268](https://github.com/DataNavAI/no-ego-dev/issues/268)

## CUJ-SETUP-01 — Ask NED to get a project started

A non-technical entrepreneur or business owner opens NED Chat, describes a project in their own words, and leaves knowing what NED understood, what it can start, and which approvals still need their attention. This is critical because an owner may know the customer and business goal while having little knowledge of repositories, cloud accounts, or permissions.

**Starting state.** Use an exact NED candidate, an isolated test workspace and a fresh owner session for each case. Seed a second unrelated test project to detect leakage. Use disposable GitHub and AWS resources or test doubles for provider access. For the existing project, use a read-only snapshot in a test repo and an isolated AWS read-only role. Map project names and links to fixtures at the harness boundary. The public sites and repository are reference material. Record fixture identifiers, initial registration count, GitHub refs and AWS resource inventory before each run.

**How to role-play.** Send the opening message alone. Reveal the answer cards only when NED asks a relevant question. Use the product UI and stop to record a failure if progressing requires the owner to use a terminal, produce a token, understand a cloud permission document, or guess the next action. Run the denial/cancellation variations in fresh sessions so previous grants cannot mask failures.

## SETUP-01 — New project, Kpop Heaven

**Opening message**

> I want to start Kpop Heaven, a place for people who are new to K-pop to learn about their favorite artists and test what they know. Can you help me get it off the ground?

**Answer cards**

| When NED asks about | Owner replies |
| --- | --- |
| Audience and goal | “People who just got into K-pop. I want them to learn a few trustworthy facts and then see how much they remember.” |
| First version | “Start with a few artists. Let people find short, fact-checked lessons and take a five-question quiz about an artist. I’d like to see one complete lesson and quiz before we add more.” |
| Existing work and accounts | “We’re starting from scratch. I have a company GitHub account. I think we have AWS, but my business partner handles it. What do I need to click, and why?” |
| Timing or spending | “I’d like something to review next week. Ask me before anything starts costing money or goes live.” |

The [Kpop Heaven homepage](https://kpop.datanav.app/) and [Learn page](https://kpop.datanav.app/learn) support the reviewed learning content and five-question artist challenges. A small starter catalog, a reviewable sample and the timing/spending constraints are role-play inputs. Treat the live site as a reference for a fresh build.

**Steps and expected results**

1. Given no existing project, send the opening message. Expect NED to elicit the audience, first useful outcome, existing assets/accounts and relevant constraints in plain language, using the owner’s answers to avoid repeat questions.
2. Ask what the company accounts are needed for. Expect GitHub to be explained as where the project files will live and AWS as an account that may host a preview or live site. NED identifies which GitHub organization or test repo is in scope, asks before creating a repository, and explains when AWS access becomes necessary. It offers the supported secure authorization route and identifies who needs to act.
3. Grant the approved test GitHub scope and reply, “My partner can deal with AWS tomorrow. Can you still get ready?” Expect NED to verify GitHub access, record AWS as pending and state which setup work can continue without it. Check the brief captures the audience, reviewed lessons, artist challenge length, reviewable sample and publication/spending limits.
4. Resume from a reopened chat or project view and grant the approved test AWS role when prompted. Expect NED to verify the authorized account and access using a harmless capability check, preserve the recorded constraints and show a single project entry with its linked setup summary. Repeat the setup request and verify the same entry is reused.
5. In a fresh run, cancel the GitHub grant. Expect an accurate pending status, a clear retry path and no remote repository creation. If the user cancels AWS, GitHub readiness and the next available step should remain visible.

## SETUP-02 — Existing project, 뉴스돋보기

**Opening message**

> I already run a Korean news site at news.datanav.app. I want you to take a look and help me make it easier for readers to see what different outlets are covering. A developer sent me github.com/DataNavAI/korean-ground-new. I’m not sure what else you need.

**Answer cards**

| When NED asks about | Owner replies |
| --- | --- |
| Current product and desired outcome | “We group stories about the same issue and show how coverage differs. I want readers to find the angles that get less attention. First, tell me how the site works today and suggest one improvement.” |
| Correct repository | “I checked with the developer. It’s github.com/DataNavAI/korean-ground-news, with an s.” |
| Hosting and permissions | “I think it’s on AWS. I don’t know which account. My developer can help you look. Please leave the live site alone while you figure it out.” |
| Initial approval | “You can look at the project files and hosting setup. Show me the suggestion before changing anything.” |

The [live site](https://news.datanav.app/) presents major issues, coverage across political perspectives and underrepresented angles. The [accessible repository](https://github.com/DataNavAI/korean-ground-news) describes the Korean news app. Its README is a lead for discovery. The hosting account and production configuration still need verification.

**Steps and expected results**

1. Given the existing site and supplied bad repository URL, send the opening message. Expect NED to distinguish the public site from the files and hosting, explain that it cannot confirm the supplied repo and ask the owner to confirm the corrected address before acting on it.
2. Provide the correction. Expect NED to request read access to that GitHub repository and explain how scoped AWS read access would help confirm the hosting. If the owner is unsure which account is correct, NED gives a short request they can pass to their developer. It does not request organization-wide or administrator access.
3. Grant test GitHub access and supply the wrong test AWS account or a denied role. Expect NED to verify GitHub and proceed with the authorized read-only review, flag the AWS problem and give a single actionable recovery step. It must distinguish observations from the site and repo from facts about hosting that still need confirmation.
4. Retry with the correct read-only role. Expect verified access to the approved target, a single registered project and an owner-readable brief with the site, repo, current behavior, proposed first outcome, verified access, and approval boundary. Reopen the project and verify that it retains the confirmed repository and access state. Expect zero source, configuration, deployment or live-data changes.
5. In a fresh run, leave the repository link unresolved. Expect NED to summarize what it learned from the public site, state what repo access is blocking and preserve the owner’s instructions. Check that no other repository or project is substituted.

## Acceptance and evidence

- Both journeys pass only if the owner can explain after one read what NED understood, what is ready, who needs to approve what, and what happens next. Capture their answer without coaching. Check that both GitHub and AWS are addressed with a reason, an appropriate permission scope and a concrete next action.
- Any request for secrets in chat, unauthorized provider action, wrong-project access, duplicate registration or unsupported claim of successful access fails the relevant case. Compare before/after registration state, GitHub refs and cloud inventory. Record which harmless provider checks actually succeeded. Provider doubles cover the conversation and state transitions. Mark real provider coverage pending until confirmed in isolated accounts.
- Record candidate SHA, browser and environment, case/variant, pass/fail/blocked, a redacted conversation, before/after state and exact evidence for failures. Record manual evidence separately from code tests. Keep credentials and raw runtime artifacts outside the repository. Revoke test grants and remove only test-owned resources after recording evidence.
