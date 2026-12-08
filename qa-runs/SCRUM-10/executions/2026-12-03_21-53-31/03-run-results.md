# Run results: SCRUM-10
Status: APPROVED
Run: 2026-12-03_21-53-31   Test cases from: analysis/2026-12-03_21-47-47
Date: 2026-12-03   Passed: 13   Failed: 1
Regression smoke (other stories): 9 passed, 0 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM10-001 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-002 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-003 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-004 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage, EventDetailsPage | PASS | | |
| TC-SCRUM10-005 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-006 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | FAIL | `expect(locator).toBeVisible() failed — getByRole('dialog', { name: 'Delete this event?' }).getByText('This action cannot be undone.')`: element not found; the dialog says "This will permanently delete the event and all associated bookings. This cannot be undone." | APP_BUG |
| TC-SCRUM10-007 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-008 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-009 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage, EventsPage | PASS | | |
| TC-SCRUM10-010 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage, BookingsPage | PASS | | |
| TC-SCRUM10-011 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-012 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-013 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | PASS | | |
| TC-SCRUM10-014 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | PASS | | |

## Notes
- TC-SCRUM10-006: the delete dialog opens, but its text differs from REQ-SCRUM10-06 (SCRUM-10 AC3 and PDF p.4 both say
  "This action cannot be undone."). The app says "This will permanently delete the event and all associated bookings. This cannot be undone."
  The expected text is copied from 01-requirements.md, so this is not healed. Reviewer: decide whether the requirement or the app is correct.
  If the app's wording is accepted, the requirement and test case must change first (not a heal).
- The generator explored the signed-in app through a temporary seed (`tests/_draft/seed-scrum10.spec.ts`, deleted). The seed signed in
  and created an event with one booking through the API. TC-013 and TC-014 were written from the "+ Add Event" form locators that SCRUM-7 already recorded,
  because recording them live would have deleted the account's custom events.
- Seen while generating (not failures): in edit mode the form heading becomes "✏️ Edit Event" and the submit button "💾 Update Event";
  the "Event deleted" toast has no "!"; featured rows carry a "Featured" badge, show "Read-only" in the Actions cell and have no buttons.
- TC-013 and TC-014 delete every custom event on the test account first (precondition "exactly 6 custom events"), so they are tagged `@exclusive`.
  The suite runs with 1 worker by default. Don't run them in parallel with other tests that create events.
- Test data: after the run the account has only the 3 featured events. The generator's leftover seed events were removed by the TC-013/014 setup.
- Page objects: `AdminEventsPage` was extended (editButton, deleteButton, rowButton, updateEventButton, cancelEditButton, priceCell, deleteDialog,
  deleteDialogText, featuredRows, cell, startEdit, setPrice, saveEdit, cancelEdit, startDelete, confirmDelete). `EventDetailsPage` got `paragraph()` (price under "Price per ticket").
  `BookingsPage` and `EventsPage` were reused as they were.
- `@smoke` added to TC-SCRUM10-002 (edit and save) and TC-SCRUM10-007 (delete). The smoke set is now 11 tests.
