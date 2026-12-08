# Run results: SCRUM-11
Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
Run: 2026-12-04_10-54-32   Test cases from: analysis/2026-12-04_10-51-09
Date: 2026-12-04   Passed: 12   Failed: 1
Regression smoke (other stories): 11 passed, 0 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM11-001 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-002 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-003 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-004 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-005 | tests/ui/bookings.spec.ts | Invalid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-006 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-007 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-008 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | PASS | | |
| TC-SCRUM11-009 | tests/ui/bookings.spec.ts | Valid scenarios | AdminBookingsPage | FAIL | `apiRequestContext.delete: socket hang up (ECONNRESET)` on `DELETE /api/bookings` in `test.afterEach` (bookings.spec.ts:22), after the test body passed | ENVIRONMENT |
| TC-SCRUM11-010 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM11-011 | tests/ui/bookings.spec.ts | Valid scenarios | BookingsPage | PASS | | |
| TC-SCRUM11-012 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage, BookingsPage | PASS | | |
| TC-SCRUM11-013 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage, BookingsPage | PASS | | |

## Notes
- TC-SCRUM11-009: every step and the "2 total bookings" check passed. The API dropped the connection during the cleanup DELETE /bookings.
  TC-009 passed in the first run, and the regression run passed straight after, so this looks like a network blip. It isn't a test or app fault and
  isn't healable. Re-run it with `npx playwright test --grep "TC-SCRUM11-009"`. Its leftover event and bookings were removed through the API after the run.
- First run (before this recorded run): TC-SCRUM11-004 failed because the test read the row count with `rows().count()` (not web-first) while
  the table was reloading after the filter change. I fixed this while authoring, before the recorded run. It now uses web-first `toHaveCount` on rows with and without status Confirmed.
  The expected result is unchanged: every visible row is Confirmed.
- TC-SCRUM11-006 (reviewer check): "View" does not open a separate details page. The URL stays `/admin/bookings` and a dialog
  "Booking — <ref>" opens with the booking's details (Reference, status, event, customer, tickets, total, Booked on). The test checks
  the test case's stated proof, "it shows the same booking reference", against that dialog. If REQ-SCRUM11-06 means a separate page (e.g. `/bookings/{id}`),
  the test case must change and this becomes an APP_BUG. The reviewer decides.
- Seen while generating (not failures):
  - Status cells are lowercase ("confirmed"), so they're matched case-insensitively against "Confirmed" from REQ-SCRUM11-03/04.
  - The column headers are Ref, Customer, Event, Qty, Total, Status, Date. The test checks each row's cells, not the header wording.
  - With the Cancelled filter the page also shows "There are no bookings matching your filters." and "0 total bookings".
  - The cancel confirmation reads "Cancel this booking?" and has no `role=dialog`. The toast reads "✓ Booking cancelled".
  - The native clear-all confirm text matched REQ-SCRUM11-10 exactly.
- TC-SCRUM11-012/013 use the booking-form and My Bookings locators that SCRUM-8/9 already recorded. They weren't re-recorded live, because recording
  the 9-booking limit would have needed its own seed.
- The generator explored the signed-in app through a temporary seed (`tests/_draft/seed-scrum11.spec.ts`, deleted with the drafts). The seed cleared bookings
  and created one event "QA EH06 SEED …" with 3 bookings. That event was deleted after the run.
- Data: every SCRUM-11 test clears all bookings of the test account in its cleanup, and TC-001/009/012/013 also clear them first. They're tagged `@exclusive`.
  Don't run them in parallel with other booking tests (the default is 1 worker). After the run, the account has no bookings and no QA EH06 events.
- Page objects: added `AdminBookingsPage` (/admin/bookings). Extended `BookingsPage` with `clearAllButton`, `emptyState`, `cardByBookingId` and `clearAll(accept)`
  (registers the native dialog handler before the click and returns the dialog message). Reused `EventDetailsPage` as is.
- Config: `messages.success.manageBookings`, `messages.pageText.manageBookings`, `messages.pageText.myBookings` and `data.manageBookings` added (SCRUM-11 REQ-IDs).
  "Booking Confirmed!" for the 10th booking (TC-012/013) reuses the SCRUM-8 message.
- `@smoke` added to TC-SCRUM11-001 (list count) and TC-SCRUM11-008 (cancel from Manage Bookings). The smoke set is now 13 tests.
