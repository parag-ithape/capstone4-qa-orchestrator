# Run results: SCRUM-7
Status: DRAFT
Run: 2026-11-30_14-03-27   Test cases from: analysis/2026-11-30_13-52-07
Date: 2026-11-30   Passed: 11   Failed: 0

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-002 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-003 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-004 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-005 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-006 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-008 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-009 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-010 | tests/ui/events.spec.ts | Valid scenarios | EventsPage, EventDetailsPage | Passed | - | - |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Valid scenarios | - (authApi fixture) | Passed | - | - |

Notes:
- Run with `npx playwright test --grep "@SCRUM-7\b" --retries=0`, 1 worker, chromium, 1.9 min.
- Tests 004–011 each create their own event and delete it through the API afterwards. After the run the account again has only "QA Seat Count Check 2311".
- Preconditions for 005–010 are created with POST /events (the test cases allow the UI or POST /events). 004 creates its event through the form.
- `API_BASE_URL` in `.env` was corrected by the reviewer to `https://api.eventhub.rahulshettyacademy.com/api` before this run.
