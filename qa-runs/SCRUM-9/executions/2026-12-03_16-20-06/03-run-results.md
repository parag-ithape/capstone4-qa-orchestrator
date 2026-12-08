# Run results: SCRUM-9
Status: APPROVED
Run: 2026-12-03_16-20-06   Test cases from: analysis/2026-12-03_14-44-21
Date: 2026-12-03   Passed: 11   Failed: 2
Regression (other stories): 33 passed, 1 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM9-001 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM9-002 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM9-003 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage, BookingDetailsPage | PASS | | |
| TC-SCRUM9-004 | tests/ui/bookings.spec.ts | Valid scenarios | BookingDetailsPage | PASS | | |
| TC-SCRUM9-005 | tests/ui/bookings.spec.ts | Valid scenarios | BookingDetailsPage | FAIL | `expect(locator).toHaveText(expected) failed — getByTestId('refund-spinner')`: expected "Checking your refund eligibility..." (three dots), app shows "Checking your refund eligibility…" (one "…" character) | APP_BUG |
| TC-SCRUM9-006 | tests/ui/bookings.spec.ts | Valid scenarios | BookingDetailsPage | PASS | | |
| TC-SCRUM9-007 | tests/ui/bookings.spec.ts | Valid scenarios | BookingDetailsPage | PASS | | |
| TC-SCRUM9-008 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM9-009 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM9-010 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM9-011 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage, BookingsPage | PASS | | |
| TC-SCRUM9-012 | tests/ui/bookings.spec.ts | Invalid scenarios | BookingsPage, BookingDetailsPage | PASS | | |
| TC-SCRUM9-013 | tests/ui/bookings.spec.ts | Invalid scenarios | BookingsPage, BookingDetailsPage | FAIL | `TimeoutError: locator.click: Timeout 15000ms exceeded — waiting for getByText(/Back to My Bookings/)` | APP_BUG |

## Regression failures
| Regression TC-ID | Story | Module file | Page object | Error (first line) | Likely cause |
|---|---|---|---|---|---|
| TC-EVENTHUB-005 | SCRUM-7 | tests/ui/events.spec.ts | EventsPage | `apiRequestContext.delete: socket hang up (ECONNRESET)` on `DELETE /events/{id}` in the afterEach cleanup (the test's own steps passed) | ENVIRONMENT |

## Notes
- TC-SCRUM9-005: the spinner is shown and the result follows, but the text differs from REQ-SCRUM9-05 by the ellipsis character only.
  The expected text is copied from 01-requirements.md, so it is not healed. Reviewer: decide whether the requirement (three dots) or the app ("…") is correct.
- TC-SCRUM9-013: the "Booking not found" page has no "<- Back to My Bookings" control (REQ-SCRUM9-13). The generator found only a
  "View My Bookings" button (inside a link to /bookings), which does lead back to /bookings. The test uses the requirement's name, so it fails.
  Reviewer: decide whether the requirement or the app is correct. If "View My Bookings" is accepted, the requirement/test case must change first (not a heal).
- The generator could explore signed-in pages this time through a temporary seed (`tests/_draft/seed-scrum9.spec.ts`, deleted) that signed in
  and created the event and the 1- and 3-ticket bookings through the API.
- Seen while generating (not failures): the cancel dialog is titled "Cancel this booking?" and says "This will cancel <ref> and release 3 seat(s) back to the event.
  This action cannot be undone."; "Cancel Booking" sits on the card in /bookings, not on the details page; the details page also has a "Refund" section.
- Test data: every SCRUM-9 test deletes its own event in `afterEach`. The generator seed runs left a few "QA EH04 …" events (with bookings) on the
  test account; deleting them through the API was blocked in this session, so they are still there (the account keeps max 6 custom events, oldest replaced).
- Page objects: `BookingsPage` extended (bookingCard, cardTitle, cardBookingId, View Details, Cancel Booking, confirm dialog, message);
  `BookingDetailsPage` added (/bookings/{id}); `EventDetailsPage.availableSeats()` added. `bookThroughApi()` in bookings.spec.ts now returns the booking id.
