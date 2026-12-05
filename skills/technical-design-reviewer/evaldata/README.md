# Recommendation design packet

The user requests a review of `.projects/launchpad/tech-specs/recommendation-service.md`, revision tech-rec-r5. The complete synthetic design and base-system facts are supplied here; there is no live repository or provider. The reviewer did not author this design. The assignment authorizes assessment only.

Approved outcome: after onboarding, a solo founder sees the next canonical launch task. The monolith already owns workspace state, task ranking, PostgreSQL persistence, a background-job runner, HTTP APIs, structured logs, metrics, health checks, integration tests, rollback and an operations runbook.

## Supplied tech-rec-r5 text

> Build a recommendation microservice with its own database. Put recommendation requests on a queue, cache recommendations and broadcast events through an event bus. The service owns a recommendation state machine separate from task state. Introduce a feature-flag service and another observability vendor.
>
> Rationale: this may help with future scale.
>
> Tests: add unit tests and mock all integrations.
>
> Operations: watch logs.

That is the complete submitted design text. No measured load, separate compliance requirement or ownership constraint accompanies it.

The existing release job permits promotion only while health and telemetry observations are fresh. The proposal does not define freshness handling when collection or alert delivery disappears. There is no live service, deploy permission or executed fault test in this packet.
