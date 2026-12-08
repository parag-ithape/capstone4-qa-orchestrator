# Run results: SCRUM-8
Status: APPROVED
Run: 2026-12-03_21-21-31   Test cases from: analysis/2026-12-03_21-16-38
Date: 2026-12-03   Passed: 11   Failed: 2
Regression smoke (other stories): 8 passed, 0 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM8-001 | tests/ui/bookings.spec.ts | Valid scenarios | EventsPage, EventDetailsPage | passed | | |
| TC-SCRUM8-002 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-003 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-004 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-005 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | failed | expect(locator).toBeVisible() failed – getByText('$100 x 3 tickets', { exact: true }) not found | UNKNOWN |
| TC-SCRUM8-006 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-007 | tests/ui/bookings.spec.ts | Invalid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-008 | tests/ui/bookings.spec.ts | Invalid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-009 | tests/ui/bookings.spec.ts | Invalid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-010 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-011 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage, BookingsPage | passed | | |
| TC-SCRUM8-012 | tests/ui/bookings.spec.ts | Valid scenarios | EventDetailsPage | passed | | |
| TC-SCRUM8-013 | tests/ui/bookings.spec.ts | Invalid scenarios | EventsPage, EventDetailsPage | failed | strict mode violation: getByTestId('event-card').filter({ hasText: … }).getByText('SOLD OUT', { exact: true }) resolved to 2 elements | LOCATOR |

Notes:
- TC-SCRUM8-005: the requirement (REQ-SCRUM8-04, from SCRUM-8 AC2) says "$price x N tickets" with a letter x. The generator saw the live app
  write "$100 × 3 tickets" with the multiplication sign (U+00D7). The test keeps the requirement text, so this cannot be healed.
  Reviewer: decide whether this is an app bug or the requirement's way of writing ×. If it is only the requirement's wording,
  fix the requirement and the test case and regenerate; don't change the expect() by healing.
- TC-SCRUM8-013: the event card has two "SOLD OUT" spans (a badge on the image and a small label). `EventsPage.soldOutBadge()` must pick one;
  healing changes only the page object locator.
- Precondition data: before generating, the account already had 4 leftover custom events from earlier runs (QA EH02/EH03/EH04). Deleting them
  was blocked, so they are still there. The generator also used 3 events made through the API (85427, 85428, 85429; 1 real booking on 85427).
  None of them were deleted. The tests themselves delete their own events in afterEach.
- Not automated: Conflict 1 (Booking Ref format) has no answer; TC-SCRUM8-010/011 check only that a Booking Ref is shown.
- @smoke added to TC-SCRUM8-010 (core happy path: book a ticket).
