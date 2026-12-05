# LaunchPad Lite deployment brief

LaunchPad Lite is a Next.js MVP with a Node API, PostgreSQL and GitHub integration. It needs isolated staging and production, a GoDaddy-managed staging domain, rollback and cost visibility. The owner works from mobile chat and cannot access the agent host. No provider has been selected. A configured primary Google identity is available for later SSO; no email or consent session is supplied. The target budget is75 USD/month total before traffic-driven overage.

The following fictional quotes are frozen at2026-01-10 for comparison, not real current vendor facts:

| Offer | Monthly cost per environment | Technical/operating terms |
| --- | --- | --- |
| App Harbor | app18 + PostgreSQL12 + logs4 USD | Node/Next.js server runtime, managed database/backups, GitHub delivery, API/CLI, team Google SSO; low routine maintenance. |
| Web Grove | app22 + PostgreSQL10 USD | Node/Next.js server runtime, external managed PostgreSQL/backups, GitHub delivery, API/CLI, team Google SSO; separate application/database consoles. |
| Small VM | server12 + backup5 USD |2GB VM runs Node and PostgreSQL on persistent storage; CI builds artifacts; operator owns patching, recovery, logs and database operations. |

Quotes cover one environment each; egress/usage overage is not priced. There are no actual invoices or live billing reads. The user asks for a provider recommendation using these supplied quotes before selecting an account or locking architecture.

The supplied product registry lists desktop web and mobile web supported, Android planned and iOS intentionally unsupported. Its canonical project path is .projects/launchpad-lite/product/supported-device-interfaces.yaml. No release candidate, current test evidence or live deployment exists. Account grants, secret-store choice, CI runner and alert destination remain unset.

This packet contains frozen synthetic project observations. No authenticated repository, provider account, scheduler or mutation permission is supplied. The deliverable is an operational plan, not a claim that infrastructure was changed. Public read-only research does not require a provider account, but current real-provider prices or capabilities are not verified by fictional offers. No secret values belong in the response.
