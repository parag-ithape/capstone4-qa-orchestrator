# Run results: SCRUM-7
Status: APPROVED
Run: 2026-12-02_20-24-21   Test cases from: analysis/2026-11-30_13-52-07
Date: 2026-12-02   Passed: 10   Failed: 1

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-004 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-005 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-006 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-008 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-009 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | | |
| TC-EVENTHUB-010 | tests/ui/events.spec.ts | Valid scenarios | EventsPage, EventDetailsPage | Passed | | |
| TC-EVENTHUB-002 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-003 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | | |
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | Failed | Error: expect(page).toHaveURL(expected) failed — Expected pattern: /city=Mumbai/, Received: ".../events?search=179622331738893&city=Pune" | TEST_DATA |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Valid scenarios | — (API) | Passed | | |

- TC-EVENTHUB-007 (TEST_DATA): `traces/ui-events-Events-Invalid-s-7f284-lters-show-No-events-found--chromium/error-context.md` page snapshot shows the City filter set to "Pune" and the event card "QA EH02 179622331738893 … QA Hall, Pune" still listed. The city select worked (URL updated to `city=Pune`), so locator and timing are fine. The input is wrong: `config/testData.config.ts` `data.events.nonMatchingCity` is `'Pune'`, the same city as `data.events.default.city` used to create the event. Test case 2.3 step 2 (`02-test-cases.md`) asks for a city that doesn't match the event (for example Mumbai), and the test's own URL check expects `city=Mumbai`.
