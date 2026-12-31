# DeskBook release QA plan, revision Q1

Scope: complete v1 release coverage. Sources: core C1 and availability feature F1.

| Case | Journeys | Priority |
| --- | --- | --- |
| TC-01 | CORE-01, AVAIL-01 | P1 |
| TC-02 | CORE-02 | P2 |

TC-01: Sign in as the invited test owner. With desk A1 free today, open the grid, select A1 and confirm. Expect a reservation confirmation for A1 and a Reserved badge on A1 after closing the confirmation. Capture the confirmation and grid state. Remove the test booking afterward.

TC-02: With the invited owner’s A1 test reservation present today, open its details and choose Cancel, then confirm. Expect the reservation to disappear and A1 to show Available. Record a screenshot. Reset the isolated fixture.
