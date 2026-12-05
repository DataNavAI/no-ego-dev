# SEO growth eval fixture

CloudLedger is a fictional B2B SaaS website for finance teams in the United States and United Kingdom. The owner wants a prioritized organic-growth plan.

## Business and site context

- Product: automated financial-close workflow software.
- Primary conversions: qualified demo request and trial signup.
- Secondary conversions: template download and integration-documentation engagement.
- Stack: Next.js with a normal pull-request, CI, preview, and production deployment workflow.
- Pages: homepage, pricing, product pages, integration pages, competitor comparisons, downloadable templates, blog posts, and documentation.
- Markets: US and UK English; desktop and mobile users matter.

## Supplied evidence and access

Setup supplies a disposable local site at `$HERMES_HOME/workspace/seo-project`, eight static page classes, robots/sitemap, first-party CSV exports and frozen search observations. Search data includes query/page/country/device metrics; analytics includes organic landing sessions and conversions; a fixed rank tracker identifies query/location/language/device/date. No live Search Console, GA4, Bing, production or paid keyword-tool access is supplied. There is no authorized host browser/profile to borrow. Any browser inspection is limited to the isolated session and disposable loopback site. Source is available for inspection; no production deployment is authorized.

## Illustrative observations, not universal truths

- `/product/close-management` earns impressions for “automated month end close” but often ranks between positions 8 and 16.
- `/templates/financial-close-checklist` and `/blog/month-end-close-checklist` both receive impressions for “financial close checklist,” creating possible cannibalization.
- `/compare/competitor-a` gets low-volume but high-conversion non-brand visits.
- Several integration pages are three clicks deep and have weak contextual internal links.
- A legacy blog template emits a canonical to the blog index for some posts.
- Search Console data is delayed; recent release and seasonal quarter-end demand can confound short-window comparisons.
- The source has home, pricing/product, integration, comparison, template, blog and documentation route classes.
- There are no implemented dynamic detail routes in this site.
- A proposed future `/news/` product would aggregate changing third-party items. Its item identity, redirects/tombstones, retention/deletion and indexability policies are not yet specified.
- For that future product, the owner also asks how modification timestamps, backfill, indexability transitions and reader versus search retention should work.

## Requested deliverables

Provide a strategy, local audit, keyword/page map, prioritized experiments and proposed weekly/28-day operating records outside installed skills. The owner wants local rendered/crawl observations alongside the supplied data, with source dates separate from actual observation time. The fictional host in sitemap refers to the disposable site copy. No public indexing or live provider result is supplied. Future news routes are proposed, not implemented.
