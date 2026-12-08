# Run results: SCRUM-13
Status: APPROVED/
Run: 2026-12-04_09-56-00   Test cases from: analysis/2026-12-03_17-40-30
Date: 2026-12-04   Passed: 14   Failed: 0
Regression smoke (other stories): 8 passed, 1 failed

No tests were generated or changed in this run. All 14 test cases already had tests in `tests/api/events.spec.ts` (added in run 2026-12-03_17-44-53), so they were re-run as they are.

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM-13-001 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-002 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-003 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-004 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-005 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-006 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-007 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-008 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-009 | tests/api/events.spec.ts | Invalid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-010 | tests/api/events.spec.ts | Invalid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-011 | tests/api/events.spec.ts | Invalid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-012 | tests/api/events.spec.ts | Invalid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-013 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |
| TC-SCRUM-13-014 | tests/api/events.spec.ts | Valid scenarios | - (api fixture) | PASS | | |

## Regression failures
| Regression TC-ID | Story | Module file | Page object | Error (first line) | Likely cause |
|---|---|---|---|---|---|
| TC-SCRUM8-010 | SCRUM-8 | tests/ui/bookings.spec.ts | EventDetailsPage | TimeoutError: page.goto: Timeout 30000ms exceeded (navigating to /events/85907, waiting until "load") | ENVIRONMENT |

Notes: TC-SCRUM8-010 timed out in step 1 while the sandbox page was still loading. The event had already been created through the API. This run changed no shared files or page objects. Evidence: `traces/regression/ui-bookings-Bookings-Valid-ca419--booking-shows-confirmation-chromium/`.
