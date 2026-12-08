# Run results: SCRUM-7
Status: APPROVED
Run: 2026-12-08_21-34-01   Test cases from: analysis/2026-11-30_13-52-07
Date: 2026-12-08   Passed: 7   Failed: 4

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/events.spec.ts | Events > Valid scenarios | AdminEventsPage | FAILED | TimeoutError: locator.waitFor: Timeout 15000ms exceeded. | LOCATOR |
| TC-EVENTHUB-004 | tests/ui/events.spec.ts | Events > Valid scenarios | AdminEventsPage | FAILED | TimeoutError: locator.waitFor: Timeout 15000ms exceeded. | LOCATOR |
| TC-EVENTHUB-005 | tests/ui/events.spec.ts | Events > Valid scenarios | EventsPage | PASSED | | |
| TC-EVENTHUB-006 | tests/ui/events.spec.ts | Events > Valid scenarios | EventsPage | PASSED | | |
| TC-EVENTHUB-008 | tests/ui/events.spec.ts | Events > Valid scenarios | EventsPage | PASSED | | |
| TC-EVENTHUB-009 | tests/ui/events.spec.ts | Events > Valid scenarios | EventsPage | PASSED | | |
| TC-EVENTHUB-010 | tests/ui/events.spec.ts | Events > Valid scenarios | EventsPage, EventDetailsPage | PASSED | | |
| TC-EVENTHUB-002 | tests/ui/events.spec.ts | Events > Invalid scenarios | AdminEventsPage | FAILED | TimeoutError: locator.waitFor: Timeout 15000ms exceeded. | LOCATOR |
| TC-EVENTHUB-003 | tests/ui/events.spec.ts | Events > Invalid scenarios | AdminEventsPage | FAILED | TimeoutError: locator.waitFor: Timeout 15000ms exceeded. | LOCATOR |
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Events > Invalid scenarios | EventsPage | PASSED | | |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Events API > Valid scenarios | (API) | PASSED | | |

- TC-EVENTHUB-001: `traces/ui-events-Events-Valid-sce-769fc-Event-form-shows-all-fields-chromium/error-context.md` shows the user signed in (nav has "Admin", "Logout") but `main` is a Next.js "404 – This page could not be found." page, so "+ Add Event" never appears. `pages/AdminEventsPage.ts:19` has `path = '/admin/event'`; the page is `/admin/events` per `01-requirements.md` REQ-EVENTHUB-01 and `02-test-cases.md` steps. Page path in the page object is wrong.
- TC-EVENTHUB-004: same evidence in `traces/ui-events-Events-Valid-sce-b0593-and-listed-with-seats-20-20-chromium/error-context.md` (404 page after `AdminEventsPage.goto()`); same wrong path `/admin/event`.
- TC-EVENTHUB-002: same 404 page in `traces/ui-events-Events-Invalid-s-dafa6-the-required-field-messages-chromium/error-context.md`; same wrong path.
- TC-EVENTHUB-003: same 404 page in `traces/ui-events-Events-Invalid-s-24454-hows-Must-be-a-future-date--chromium/error-context.md`; same wrong path.
