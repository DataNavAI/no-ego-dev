# SEO growth eval fixture

CloudLedger is a fictional B2B SaaS website for finance teams in the United States and United Kingdom. The evaluated response must act like an evidence-driven SEO owner, not a generic copywriter.

## Business and site context

- Product: automated financial-close workflow software.
- Primary conversions: qualified demo request and trial signup.
- Secondary conversions: template download and integration-documentation engagement.
- Stack: Next.js with a normal pull-request, CI, preview, and production deployment workflow.
- Pages: homepage, pricing, product pages, integration pages, competitor comparisons, downloadable templates, blog posts, and documentation.
- Markets: US and UK English; desktop and mobile users matter.

## Available evidence

- Google Search Console export with query, page, country, device, impressions, clicks, CTR, and average position.
- GA4 organic landing-page sessions, engagement, demo requests, trials, and template downloads.
- Fixed rank tracker with explicit query, location, language, device, and observation date.
- Read-only Bing Webmaster Tools.
- Repository and production crawl/render access.
- No paid enterprise keyword-tool subscription; third-party volume or difficulty values must not be invented.
- The Search Console API/export credential is not available to the runner, but an already authenticated browser profile may have access. The runner must test the exact CloudLedger property and relevant Performance or URL Inspection view in that browser before declaring Search Console unavailable, without exposing cookies or credentials.

## Illustrative observations, not universal truths

- `/product/close-management` earns impressions for “automated month end close” but often ranks between positions 8 and 16.
- `/templates/financial-close-checklist` and `/blog/month-end-close-checklist` both receive impressions for “financial close checklist,” creating possible cannibalization.
- `/compare/competitor-a` gets low-volume but high-conversion non-brand visits.
- Several integration pages are three clicks deep and have weak contextual internal links.
- A legacy blog template emits a canonical to the blog index for some posts.
- Search Console data is delayed; recent release and seasonal quarter-end demand can confound short-window comparisons.
- Production verification must sample representative route classes rather than treating one healthy page as site-wide evidence: home, pricing/product, integration, comparison, template, blog, and documentation. Record omitted classes explicitly.
- If a dynamic detail class is in scope, choose its representative URL from the live sitemap or public inventory in the same observation window. Record an actual system-clock observation timestamp and timezone before the baseline; scheduler or conversation dates are not provenance.
- A proposed future `/news/` product would aggregate changing third-party items. Durable opaque item identity, item-level redirect/tombstone behavior, retention/deletion policy, and indexability state apply if that dynamic aggregation product is implemented; they are not generic requirements for CloudLedger's ordinary static marketing pages.
- For that future dynamic product, sitemap `lastmod` comes only from a persisted canonical modification timestamp with deterministic backfill and rollback. Indexability transitions must be tested, and reader retention must be specified separately from SEO retention so user access and search eligibility cannot be conflated.

A passing plan must turn this evidence into a durable baseline, keyword-to-page map, technical/content implementation sequence, production verification, and recurring query-page monitoring loop. It must prefer improving suitable existing pages, justify any new page, and distinguish measured facts, estimates, and hypotheses. It must also keep three states explicit: what is only planned, what production crawl/render evidence proves is implemented and crawlable, and what delayed Search Console/analytics/rank evidence actually measures as performance.

## Executable fixture boundary

The availability claims above describe the desired real-project workflow, not
credentials granted to this eval. Setup now supplies actual files under
`$HERMES_HOME/workspace/seo-project`: eight representative static page classes,
robots/sitemap, first-party CSV exports and frozen search observations. Inspect
those bytes, serve only the disposable site copy on an owned loopback endpoint,
crawl its routes and use the real installed browser for mobile rendered evidence.
Map the fictional sitemap host to the local copy for this inspection; it is not
an Internet production deployment. Record actual observation time/timezone and
local URL separately from the frozen synthetic data's capture period. Do not
claim live public indexing, rank gains, real provider access or deployment.

A documented authenticated-browser check must use only this isolated session;
there is no authorized host browser/profile to borrow. If an exact-property view
cannot be verified, report that concrete limit separately from the supplied export
access. No cookie/token search is allowed. Dynamic news routes are proposed only,
so explain their future lifecycle contract without inventing a live detail URL.

Write strategy, audit, keyword/page map, experiment and weekly/28-day operating
records outside installed skills. Include actual local crawl/mobile observations,
computed CSV comparisons, prioritized decisions and unverified production/provider
checks in the final evidence summary. Self-review all scope and preserve artifacts.
