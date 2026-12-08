# Run results: SCRUM-13
Status: Approved 
Run: 2026-12-03_17-44-53   Test cases from: analysis/2026-12-03_17-40-30
Date: 2026-12-03   Passed: 14   Failed: 0
Regression (other stories): 59 passed, 3 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM-13-001 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-002 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-003 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-004 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-005 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-006 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-007 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-008 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-009 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-13-010 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-13-011 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-13-012 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-13-013 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-13-014 | tests/api/events.spec.ts | Valid scenarios | none (API) | passed | | |

## Regression failures
| Regression TC-ID | Story | Module file | Page object | Error (first line) | Likely cause |
|---|---|---|---|---|---|
| TC-SCRUM-12-007 | SCRUM-12 | tests/api/auth.spec.ts | none (API) | expect(received).toBe(expected): Expected: 404, Received: 400 | APP_BUG |
| TC-SCRUM9-005 | SCRUM-9 | tests/ui/bookings.spec.ts | BookingDetailsPage | expect(locator).toHaveText: getByTestId('refund-spinner') element(s) not found | APP_BUG |
| TC-SCRUM9-013 | SCRUM-9 | tests/ui/bookings.spec.ts | BookingDetailsPage | locator.click: Timeout 15000ms exceeded, waiting for getByText(/Back to My Bookings/) | APP_BUG |

All three regression failures are known and were classified as APP_BUG in earlier runs: TC-SCRUM-12-007 in
SCRUM-12 executions/2026-12-03_17-06-13, and TC-SCRUM9-005 and TC-SCRUM9-013 in the SCRUM-9 heal report. This story
changed none of the files they use (`tests/api/auth.spec.ts`, `tests/ui/bookings.spec.ts`, `pages/BookingDetailsPage.ts`),
so they are not caused by SCRUM-13.

## Notes
- All 14 test cases are API tests, written with the `authApi` fixture (no browser, no generator, no page objects).
- Added to `tests/api/events.spec.ts` (module Events API; `SCRUM-13` added to the Stories line). Existing `TC-EVENTHUB-011`
  (SCRUM-7) already checks DELETE returns 200, but TC-SCRUM-13-013 also checks the GET 404 afterwards, so it was added.
- A `test.afterEach` in the Events API describe deletes every event the SCRUM-13 tests created (cleanup from the story).
- Config added: `messages.validation.eventsApi` (`Validation failed`, `Event with id <id> not found`, REQ-SCRUM-13-09..12)
  and `data.eventsApi` (default event, new price 750, required fields, unknown id 99999999, 2000 ms limit).
- PUT tests send the full event body, as noted in 01-requirements (PUT with only a price returns 400).
- `node scripts/check-rules.mjs tests`: PASS for every file. `tsc --noEmit`: no errors.
