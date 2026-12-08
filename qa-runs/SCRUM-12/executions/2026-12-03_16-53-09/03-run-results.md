# Run results: SCRUM-12
Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
Run: 2026-12-03_16-53-09   Test cases from: analysis/2026-12-03_16-49-55
Date: 2026-12-03   Passed: 14   Failed: 1
Regression (other stories): 44 passed, 3 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM-12-001 | tests/api/auth.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-12-002 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-003 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-004 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-005 | tests/api/auth.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-12-006 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-007 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | failed | expect(received).toBe(expected): Expected: 404, Received: 400 | APP_BUG |
| TC-SCRUM-12-008 | tests/api/auth.spec.ts | Valid scenarios | none (API) | passed | | |
| TC-SCRUM-12-009 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-010 | tests/api/auth.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-011 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-012 | tests/api/events.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-013 | tests/api/bookings.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-014 | tests/api/bookings.spec.ts | Invalid scenarios | none (API) | passed | | |
| TC-SCRUM-12-015 | tests/api/auth.spec.ts | Valid scenarios | none (API) | passed | | |

Notes:
- TC-SCRUM-12-007: POST /auth/login with an unregistered email returns `400 {"success":false,"error":"Invalid email or password"}` (checked again by hand on 2026-12-03).
  REQ-SCRUM-12-05 (SCRUM-12 AC4, PDF p.4 and p.8) requires 404. This is an app bug to report, not something to heal.
- Not added again (already covered): none. SCRUM-12 is the first story with Auth API tests. `tests/api/auth.spec.ts` and `tests/api/bookings.spec.ts` are new module files; TC-SCRUM-12-011/012 were added to the existing `tests/api/events.spec.ts`.
- No page objects added or changed (all test cases are API). Test data added to `config/testData.config.ts` under `data.authApi`. No new messages or endpoints were needed.

## Regression failures
| Regression TC-ID | Story | Module file | Page object | Error (first line) | Likely cause |
|---|---|---|---|---|---|
| TC-EVENTHUB-009 | SCRUM-8 | tests/ui/bookings.spec.ts | none (cleanup via authApi) | apiRequestContext.delete: socket hang up (ECONNRESET) on DELETE /events/{id} | ENVIRONMENT |
| TC-SCRUM9-005 | SCRUM-9 | tests/ui/bookings.spec.ts | BookingDetailsPage | expect(locator).toHaveText: getByTestId('refund-spinner') element(s) not found | TIMING |
| TC-SCRUM9-013 | SCRUM-9 | tests/ui/bookings.spec.ts | BookingDetailsPage | locator.click: Timeout 15000ms exceeded, waiting for getByText(/Back to My Bookings/) | APP_BUG |

Regression notes:
- None of these files were changed by SCRUM-12. The only shared file changed is `config/testData.config.ts`, and only a new `authApi` group was added there.
- TC-SCRUM9-013: the not-found page now shows a button "View My Bookings" (link to /bookings). REQ-SCRUM9 says "<- Back to My Bookings". The app label differs from the requirement, so a human needs to decide whether this is a bug or a requirement change. Don't heal it by changing the locator.
- TC-SCRUM9-005: the refund spinner text is short-lived. This is probably a timing issue (it passed in earlier SCRUM-9 runs).
