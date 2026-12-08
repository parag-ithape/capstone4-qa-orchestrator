# Run results: SCRUM-7
Status: APPROVED
Run: 2026-12-02_20-36-56   Test cases from: analysis/2026-11-30_13-52-07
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
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | Failed | Error: expect(locator).toBeVisible() failed — Locator: getByRole('heading', { name: 'No matching events found' }), element(s) not found | UNKNOWN |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Valid scenarios | — (API) | Passed | | |

- TC-EVENTHUB-007 (UNKNOWN — none of the healable causes fits, and it isn't APP_BUG): `traces/ui-events-Events-Invalid-s-7f284-lters-show-No-events-found--chromium/error-context.md` shows the city filter set to Mumbai, no event cards, and the app showing `heading "No events found" [level=3]`. So the filters, locator and timing all work. `01-requirements.md` REQ-EVENTHUB-08 (SCRUM-7 AC5; EH-02 AC5 p.3; web app) says the text is "No events found", which matches the app. The mismatch is in the expected text: `config/messages.config.ts:53` has `noEventsFound: 'No matching events found'`. That is not APP_BUG, because the expected text doesn't match the requirement. Healing can't fix it either, because rule 7 forbids changing `config/messages.config.ts`. A human needs to set `messages.config.ts:53` back to the requirement text "No events found".
