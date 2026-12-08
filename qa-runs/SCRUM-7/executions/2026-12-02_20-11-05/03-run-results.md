# Run results: SCRUM-7
Status: APPROVED
Run: 2026-12-02_20-11-05   Test cases from: analysis/2026-11-30_13-52-07
Date: 2026-12-02   Passed: 9   Failed: 2

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-004 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Failed | Error: expect(locator).toBeVisible() failed — getByTestId('events-table-row').filter({ hasText: 'QA EH02 1796222478662986' }): element(s) not found | LOCATOR |
| TC-EVENTHUB-005 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-006 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-008 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Failed | Error: apiRequestContext.delete: socket hang up (ECONNRESET) | ENVIRONMENT |
| TC-EVENTHUB-009 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-010 | tests/ui/events.spec.ts | Valid scenarios | EventsPage, EventDetailsPage | Passed | | |
| TC-EVENTHUB-002 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-003 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Valid scenarios | — (API) | Passed | | |

- TC-EVENTHUB-004 (LOCATOR): `traces/ui-events-Events-Valid-sce-b0593…/error-context.md` page snapshot shows the row "QA EH02 1796222478662986 Workshop Pune 2 Dec 2027 $100 20/20" in All Events, so the event was created and listed with the expected seats (REQ-EVENTHUB-05, `config/messages.config.ts` seatsFull '20/20' matches). The DOM in `trace.zip` gives the rows `data-testid="event-table-row"`, but `pages/AdminEventsPage.ts:39` `row()` uses `getByTestId('events-table-row')`, so the test id doesn't match.
- TC-EVENTHUB-008 (ENVIRONMENT): all 4 test steps (search, Category + City, URL check, reload) finished without error in `results.json`. The only error comes from the `afterEach` cleanup (`tests/ui/events.spec.ts:16`): `DELETE https://api.eventhub.rahulshettyacademy.com/api/events/83851` got "socket hang up (ECONNRESET)", meaning no response from the sandbox API. Test data and locators were not involved. Event 83851 may still exist in the sandbox.
