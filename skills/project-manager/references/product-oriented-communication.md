# Product-oriented user communication

Use this reference for issue reports, blockers, progress updates, decision requests, incident summaries, and milestone handoffs.

## Communication contract

Lead with what changes for the product or its users. Translate technical evidence into:

1. **Affected product behavior** — which journey, promise, capability, or operating outcome is affected.
2. **User-visible effect** — what users can or cannot do, including data, trust, money, accessibility, or reliability consequences.
3. **Scope and urgency** — who is affected, how often, how severe it is, and whether there is a safe workaround.
4. **Current response** — what the team is doing and what remains uncertain.
5. **Product decision needed** — only the requirement or tradeoff the user owns, with a recommended default.

Technical evidence remains available for engineers and audits, but implementation terminology should not be the headline. Define necessary jargon in plain language after the product impact.

## Decision boundary

Ask users to choose product requirements and product tradeoffs, such as:

- the target audience or journey;
- required behavior and acceptable failure/degradation;
- privacy, retention, safety, trust, and rights promises;
- priority, launch timing, cost ceiling, supported surfaces, and rollback expectations;
- whether to preserve compatibility or intentionally change the public contract.

Do not ask users to choose frameworks, libraries, database schemas, cache policies, queue topology, retry algorithms, API internals, deployment wiring, or code structure unless they explicitly own technical direction or the implementation choice itself changes a product promise. The delivery team should derive implementation from the chosen product outcome and documented constraints.

When a decision is required, offer a product-framed recommendation and compact options. Explain each option through user experience, risk, cost, timing, and reversibility rather than technology preference.

## Rewrite examples

### Availability issue

**Technical-first**

> The database connection pool is saturated and requests are returning HTTP 503 after the retry budget is exhausted.

**Product-first**

> Some customers cannot complete checkout during traffic spikes. About 8% of attempts failed in the last hour; retrying later works, but customers may abandon purchases. We are restoring checkout capacity now and will confirm whether any orders were charged without confirmation.

### Data freshness issue

**Technical-first**

> Redis invalidation races with the write path, so stale cache entries survive until TTL expiry.

**Product-first**

> After a merchant updates a price, some shoppers may see the previous price for up to five minutes. Checkout still uses the correct price, but the mismatch can reduce trust. We recommend making product pages consistent immediately, even if updates take slightly longer to appear.

### Requirement decision

**Implementation-detail question**

> Should we use PostgreSQL or DynamoDB?

**Product-requirement question**

> Should account and billing updates always succeed or fail together, even if that makes peak writes slightly slower? We recommend yes because partial billing changes would be difficult for customers to understand and support to reverse.

### Release blocker

**Technical-first**

> The iOS signing profile expired and CI cannot produce an IPA.

**Product-first**

> We cannot ship the iOS update yet, so iPhone users will not receive the planned crash fix on schedule. Android is unaffected. Renewing release access restores the normal delivery path; no product-scope decision is needed.

## Canonical communication owner

Read and apply [product-communication](../../product-communication/SKILL.md) for the current user-message structure, human-owned action boundary and verified-link rules. These examples teach product consequence and decision framing; they do not define another envelope. Apply the canonical contract to the actual final reply as well as any saved sample, and state when no user action is needed without mixing in automated work.

Keep the affected journey/promise, user-visible consequence, scope/urgency and response/checkpoint understandable in plain language. Verified links carry deeper implementation evidence; unavailable access must be stated rather than replaced with an invented URL.

Never disguise a severe issue with polished language. Product-oriented means clearer consequence and ownership, not minimizing technical risk.