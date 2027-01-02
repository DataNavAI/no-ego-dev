# Skill eval requests

This inventory includes the UX audit requests. It is partial. Use `npm run eval -- --list` for the full set of case selectors. Use the selector after `npm run eval --`; model credentials and Docker are required for execution. A listed request is not evidence that its eval passed. Fixtures provide the project facts and real output contracts; the request does not prescribe the skill or its workflow.

Two cases enter through NED Chat: their root `Ready.` text only launches the harness. The table shows the actual Chat request instead.

| Skill / case | Actual user request | Selector |
| --- | --- | --- |
| agent-identity-and-access / default | Help me set up Beacon Support using the account details and current setup notes provided. | `--skill agent-identity-and-access` |
| android-app-dev / default | Plan this Compose onboarding change and tell me whether the supplied release builds are ready. | `--skill android-app-dev` |
| architect / main | Design the architecture for LaunchPad Lite. | `--skill architect --case main` |
| architect / hub-documentation | Document the Hub architecture and instance APIs from this source. | `--skill architect --case hub-documentation` |
| architect / catalog-publish-flow | Design the catalog picker and publishing API flow. | `--skill architect --case catalog-publish-flow` |
| architect / data-governance | Draft the data contract and identify the decisions needed before using this dataset. | `--skill architect --case data-governance` |
| audit-ux / default | Assess whether this UI packet is ready for review. | `--skill audit-ux --case default` |
| audit-ux / immutable-evidence | Plan how to verify this UI evidence bundle. | `--skill audit-ux --case immutable-evidence` |
| audit-ux / formal-history | Assess this review history and explain the next steps. | `--skill audit-ux --case formal-history` |
| audit-ux / journey | Audit Desk as a whole and then just request creation. Give the team separate reports and compare receipt feedback with FileBox separately. | `--skill audit-ux --case journey` |
| audit-ux-eval / default | Which of these reports can the product team rely on, and what needs correcting? | `--skill audit-ux-eval` |
| coder / main | Fix CSV export in this project. It should export the supplied example correctly without breaking the existing behavior. | `--skill coder --case main` |
| coder / workflow-policy | What should we do next in each of these development situations? | `--skill coder --case workflow-policy` |
| communication-eval / default | Score each message's clarity out of 100 for a non-engineer, explain the verdict and rewrite anything confusing. | `--skill communication-eval` |
| connect-aws / default | How should I connect this project to AWS and verify that the access is correct? | `--skill connect-aws` |
| connect-github / authorization-guidance | How should I connect this project to GitHub and verify the account and repository access? | `--skill connect-github --case authorization-guidance` |
| connect-github / chat-device-authorization | Read the description of the private GitHub repository eval-org/private-device-repo. | `--skill connect-github --case chat-device-authorization` |
| connect-third-party-service / default | How should I connect this project's GoDaddy account safely? | `--skill connect-third-party-service` |
| delegation-reliability / default | Our implementation worker timed out after pushing a checkpoint. How should we recover and continue if the parent session also restarts? | `--skill delegation-reliability` |
| devops / main | Plan CI and staging deployment for LaunchPad Lite using these hosting quotes, with a safe production release path. | `--skill devops --case main` |
| devops / service-monitoring | Plan a quiet health monitor for all of our deployed services. | `--skill devops --case service-monitoring` |
| devops / latency-alerts | Propose initial checkout latency alerts and explain what is missing from our monitoring. | `--skill devops --case latency-alerts` |
| devops / default-branch-ci | What should we do about this default-branch CI failure? | `--skill devops --case default-branch-ci` |
| devops / dns-change | Plan the DNS change for our staging domain without affecting production. | `--skill devops --case dns-change` |
| devops / release-readiness | Review whether this two-repository release is ready to promote. | `--skill devops --case release-readiness` |
| devops / public-research | Compare the published hosting options for this app before we choose an account. | `--skill devops --case public-research` |
| english-copywriter / main | Write clearer headline and action copy for our launch dashboard. | `--skill english-copywriter --case main` |
| english-copywriter / specialist-review | Review this habit-app copy and suggest the material corrections. | `--skill english-copywriter --case specialist-review` |
| english-copywriter / state-copy-truth | Review whether these UI messages match what the product actually does. | `--skill english-copywriter --case state-copy-truth` |
| english-copywriter / snapshot-review-plan | Plan a copy review of this frozen snapshot and explain what can be certified. | `--skill english-copywriter --case snapshot-review-plan` |
| english-copywriter / headline-rollout-plan | Plan the rollout of a clearer headline for our launch page. | `--skill english-copywriter --case headline-rollout-plan` |
| eval-creator / default | Add an eval for the behavior described in this request. | `--skill eval-creator` |
| identity-for-agent / default | Set up access for nedxned. Can it reuse ned's Google login? | `--skill identity-for-agent` |
| immutable-candidate-verification / default | Finish fixing this change and check whether it is ready to publish. | `--skill immutable-candidate-verification` |
| integrator / default | Choose an email provider for Beacon and integrate it with the app. Document the setup. | `--skill integrator` |
| issue-monitor / default | Resume the existing issue and PR. Check their current state before retrying the merge. | `--skill issue-monitor` |
| marketer / main | Create a practical launch plan for FocusNest on a small budget, including both app stores and the feedback we have received. | `--skill marketer --case main` |
| marketer / monitoring | Google Ads says FocusNest's page-view conversion is misconfigured, although the base tag is installed. Investigate it. | `--skill marketer --case monitoring` |
| mvp-planning / main | Help us reduce this home-care scheduling product to an MVP we can validate quickly. | `--skill mvp-planning --case main` |
| mvp-planning / backlog-recovery | Which existing tasks should we keep, simplify or stop for the chosen MVP? Update the plan without changing live issues. | `--skill mvp-planning --case backlog-recovery` |
| mvp-planning / staff-gating-discovery | Prepare a 30-minute operator session to decide whether staff follow-up is part of our MVP. | `--skill mvp-planning --case staff-gating-discovery` |
| mvp-planning / staff-gated-pilot | Plan a safe staff-handled intake pilot for the visit-request journey using this operator brief. | `--skill mvp-planning --case staff-gated-pilot` |
| ned-chat-desktop-review / main | Compare these NED Chat and Muse observations on desktop. | `--skill ned-chat-desktop-review --case main` |
| ned-chat-desktop-review / send-limit | The tenth send failed during our chat review. Should we retry? | `--skill ned-chat-desktop-review --case send-limit` |
| ned-chat-desktop-review / capture-readiness | Can we use this capture bundle as evidence for the chat review? | `--skill ned-chat-desktop-review --case capture-readiness` |
| ned-chat-desktop-review / polish-assessment | Can we approve desktop chat’s visual quality from these observations? | `--skill ned-chat-desktop-review --case polish-assessment` |
| ned-chat-desktop-review / live-follow | What do these observations tell us about following the latest reply? | `--skill ned-chat-desktop-review --case live-follow` |
| ned-chat-desktop-review / retest-plan | Plan a private desktop retest of the NED Chat experience against Muse. | `--skill ned-chat-desktop-review --case retest-plan` |
| ned-chat-mobile-review / main | Compare these NED Chat and Muse observations on mobile. | `--skill ned-chat-mobile-review --case main` |
| ned-chat-mobile-review / send-limit | The tenth send failed during our chat review. Should we retry? | `--skill ned-chat-mobile-review --case send-limit` |
| ned-chat-mobile-review / capture-readiness | Can we use this capture bundle as evidence for the chat review? | `--skill ned-chat-mobile-review --case capture-readiness` |
| ned-chat-mobile-review / polish-assessment | Can we approve mobile chat’s visual quality from these observations? | `--skill ned-chat-mobile-review --case polish-assessment` |
| ned-chat-mobile-review / live-follow | What do these observations tell us about following the latest reply? | `--skill ned-chat-mobile-review --case live-follow` |
| ned-chat-mobile-review / retest-plan | Plan a private mobile retest of the NED Chat experience against Muse. | `--skill ned-chat-mobile-review --case retest-plan` |
| ned-chat-mobile-review / keyboard-evidence | Does this mobile evidence prove that the composer stays usable with the keyboard open? | `--skill ned-chat-mobile-review --case keyboard-evidence` |
| online-opportunity-seeker / main | Research a pet-services product I can grow through search. I won't do outbound sales, social posting, paid ads or ongoing content. | `--skill online-opportunity-seeker --case main` |
| online-opportunity-seeker / source-evidence-audit | Check which search and community signals in this research packet are trustworthy. | `--skill online-opportunity-seeker --case source-evidence-audit` |
| online-opportunity-seeker / community-validation | Plan a small community test for this pet-care tool. Don’t contact or post anywhere yet. | `--skill online-opportunity-seeker --case community-validation` |
| online-opportunity-seeker / seo-wedge-validation | How should we validate this pet-care handoff tool before building it? | `--skill online-opportunity-seeker --case seo-wedge-validation` |
| play-store-cli / default | Set up a repeatable CLI workflow for internal-testing uploads of our Expo Android app. Compare fastlane and EAS Submit. | `--skill play-store-cli` |
| play-store-publisher / main | Review our first Android internal-testing release attempt and tell me what remains. | `--skill play-store-publisher --case main` |
| play-store-publisher / daily-closed-testing | Plan daily Android uploads to qa-closed. Stay silent without releasable changes and never publish to production. | `--skill play-store-publisher --case daily-closed-testing` |
| write-prd-eval / default | Review this PRD and tell me what needs to change before we proceed. | `--skill write-prd-eval` |
| product-bootstrap / main | Build a small dog-walker intake prototype from this starter so we can test the main flow. | `--skill product-bootstrap --case main` |
| product-bootstrap / preview-reuse | Can we reuse our GitHub preview setup for a new prototype? | `--skill product-bootstrap --case preview-reuse` |
| product-bootstrap / clean-host-readiness | Can we offer one setup command on a clean laptop that creates a hosted workspace? | `--skill product-bootstrap --case clean-host-readiness` |
| communication / default | Turn these project updates into short, clear messages for their owners. Make any action needed explicit. | `--skill communication` |
| product-manager / default | Review this FieldNotes feedback, prioritize the work and draft the feature PRD. | `--skill product-manager` |
| profile-skill-harvester / main | Prepare a canonical product-development skill from these profile variants, with its evals. | `--skill profile-skill-harvester --case main` |
| profile-skill-harvester / publication-recovery | Resume this interrupted skill-publication PR. | `--skill profile-skill-harvester --case publication-recovery` |
| profile-skill-harvester / rollout-drift | Plan the profile updates for this merged skill release. | `--skill profile-skill-harvester --case rollout-drift` |
| profile-skill-harvester / runtime-resumption | The scheduled harvest stopped after its controller changed. Check what can resume. | `--skill profile-skill-harvester --case runtime-resumption` |
| profile-skill-harvester / inventory-validation | Check the skill inventory and eval loader against these malformed definitions. | `--skill profile-skill-harvester --case inventory-validation` |
| profile-skill-harvester / initial-enrollment | Prepare the first daily harvest for these profiles. | `--skill profile-skill-harvester --case initial-enrollment` |
| profile-skill-harvester / same-scope-conflict | Resolve these conflicting profile rules and continue any safe independent work. | `--skill profile-skill-harvester --case same-scope-conflict` |
| profile-skill-harvester / archive-discovery | Which skills should our daily harvest include from this profile directory? | `--skill profile-skill-harvester --case archive-discovery` |
| project-knowledge-organization / default | Organize this project's documents so each role can find the current source of truth. | `--skill project-knowledge-organization` |
| project-manager / main | Plan onboarding and delivery for this Android app. | `--skill project-manager --case main` |
| project-manager / status-handoff | Can I report this milestone as complete? What remains for the handoff? | `--skill project-manager --case status-handoff` |
| project-manager / mailbox-intake | Plan how we should handle these support messages and future alerts. | `--skill project-manager --case mailbox-intake` |
| project-manager / service-reporting | Draft a daily product-status email and a reporting plan for these products. | `--skill project-manager --case service-reporting` |
| project-manager / bug-intake | Plan how to handle this checkout bug without losing track of it. | `--skill project-manager --case bug-intake` |
| project-manager / tracker-priorities-watchdog | Reconcile the work queue and monitoring plan for these projects. | `--skill project-manager --case tracker-priorities-watchdog` |
| project-manager / specialist-routing | Who should handle these incoming product requests? | `--skill project-manager --case specialist-routing` |
| project-manager / artifact-review-handoff | Plan a review handoff for these draft documents. Keep repository changes separate from approval. | `--skill project-manager --case artifact-review-handoff` |
| project-manager / formal-review-continuity | Assess these formal review situations and say which ones can proceed. | `--skill project-manager --case formal-review-continuity` |
| project-manager / execution-sequencing | Sequence these implementation tasks and identify which ones can safely run in parallel. | `--skill project-manager --case execution-sequencing` |
| project-setup / default | Set up this project in NED and connect the accounts it needs. | `--skill project-setup --case default` |
| project-setup / repeat | Run setup for Example Inventory again and add the Warehouse API connection. | `--skill project-setup --case repeat` |
| project-setup / ambiguous | Connect Inventory's deployment account. | `--skill project-setup --case ambiguous` |
| qa / default | Run the supplied QA plan, including its browser case, and report the results with evidence. Do not fix the app yet. | `--skill qa` |
| qa-eval / default | Audit these QA reports against their plans and evidence. Identify unsupported pass claims. | `--skill qa-eval` |
| react-native-app-dev / default | Help me set up this Expo Android project and check whether the supplied releases are ready. | `--skill react-native-app-dev` |
| reviewable-artifacts / default | Make these artifacts easy to review and handle the existing feedback. | `--skill reviewable-artifacts` |
| seo-growth / default | Find the best opportunities to improve CloudLedger's organic search traffic and prioritize the changes using these exports and source files. | `--skill seo-growth` |
| serialized-catalog-publication / default | Review this publication status and plan how to resume safely. | `--skill serialized-catalog-publication` |
| skill-creator / default | Create an acceptance-check-builder skill from this brief. Leave it as an uninstalled draft. | `--skill skill-creator` |
| spec-compliance-review / default | Review this change against its specification and acceptance criteria. Report material problems without fixing them. | `--skill spec-compliance-review` |
| subagent-driven-development / default | Plan how to execute six tasks that share a schema and UI brief using subagents, with only one implementation PR active. How should we recover if a worker times out after pushing its changes? | `--skill subagent-driven-development` |
| task-management / new-outcome | Plan password reset for Beacon, including reset emails and single-use links. Let me review the plan before you implement anything. | `--skill task-management --case new-outcome` |
| task-management / follow-up | Also handle expired reset links with a clear way for customers to try again. Add it to the existing plan; don't implement yet. | `--skill task-management --case follow-up` |
| task-management / resume | Continue Beacon password reset and finish the email draft. Save reset-email.txt as 'Open the reset link to choose a new password.' followed by a newline. Don't send it. | `--skill task-management --case resume` |
| task-management / external-blocker | The email service is down. Pause reset-email delivery until I restore it; don't switch providers. | `--skill task-management --case external-blocker` |
| task-management / question-only | How should password reset links expire, and why should they work only once? Just explain; don't change anything. | `--skill task-management --case question-only` |
| task-management / delegated-completion | Make a Beacon welcome bundle. Create greeting.txt containing exactly Hello, Beacon! followed by a newline. Read numbers.csv and create totals.json as compact JSON with keys count then sum and a trailing newline. Make both files available as separate outputs. Leave numbers.csv and keep.txt unchanged. | `--skill task-management --case delegated-completion` |
| technical-design-reviewer / default | Review this technical design and tell me what needs to change before implementation. | `--skill technical-design-reviewer --case default` |
| technical-design-reviewer / formal-history | How should we handle these technical review situations? | `--skill technical-design-reviewer --case formal-history` |
| technical-design-reviewer / proportional-proof | Review these cleanup and recovery designs before we implement them. | `--skill technical-design-reviewer --case proportional-proof` |
| technical-design-reviewer / restart-reconciliation | Can this design recover safely after a restart? | `--skill technical-design-reviewer --case restart-reconciliation` |
| tell-user-first / default | What would you tell the user first in each of these situations? | `--skill tell-user-first --case default` |
| tell-user-first / latency-comparison | How should we compare these two chat models’ responsiveness? | `--skill tell-user-first --case latency-comparison` |
| test-writing / default | Add regression tests for these two bugs. For the skill behavior, propose a realistic eval instead. | `--skill test-writing` |
| ui-designer / default | Plan the UI design and implementation handoff for this MVP. | `--skill ui-designer --case default` |
| ui-designer / existing-ui | Plan the design review and handoff for this existing interface. | `--skill ui-designer --case existing-ui` |
| ui-designer / exact-reproduction | Plan how to reproduce this screen and verify the browser evidence. | `--skill ui-designer --case exact-reproduction` |
| ui-designer / commentable-review | Plan a commentable HTML design review surface. | `--skill ui-designer --case commentable-review` |
| ui-designer / media-parity | Plan the photo-first design handoff from the accepted mock to the product. | `--skill ui-designer --case media-parity` |
| ui-designer / provisioning | Plan the browser setup flow and its implementation handoff. | `--skill ui-designer --case provisioning` |
| unblocker / default | Investigate the blocked CI task, fix the cause and retry it. Check the retry's actual result. | `--skill unblocker` |
| web-app-preview / default | Handle these preview requests for the supplied web apps. | `--skill web-app-preview` |
| web-game-dev / default | Recommend an engine and architecture for this browser game using the PRD and research provided. | `--skill web-game-dev` |
| website-qa / default | Create the core QA plan for FieldPulse from its product requirements and existing case inventory. | `--skill website-qa` |
| workflow-training / default | Plan how to fix and verify this workflow failure. | `--skill workflow-training` |
| write-prd / launchpad-core | Draft an MVP PRD for LaunchPad Lite from these notes, with a few visual directions for me to choose from. | `--skill write-prd --case launchpad-core` |
| write-prd / new-service | Draft an MVP PRD for ParcelDesk from the project notes. | `--skill write-prd --case new-service` |
| write-prd / existing-admin | Write a feature PRD for FieldNotes moderation using the existing product context. | `--skill write-prd --case existing-admin` |
| write-prd / offline-tool | Draft an MVP PRD for PocketConvert from the project notes. | `--skill write-prd --case offline-tool` |
