# Run results: SCRUM-7
Status: Approved
Run: 2026-11-30_16-56-38   Test cases from: analysis/2026-11-30_13-52-07
Date: 2026-11-30   Passed: 10   Failed: 1

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-002 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-003 | tests/ui/events.spec.ts | Invalid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-004 | tests/ui/events.spec.ts | Valid scenarios | AdminEventsPage | Passed | - | - |
| TC-EVENTHUB-005 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-006 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-007 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-008 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Passed | - | - |
| TC-EVENTHUB-009 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | Failed | TimeoutError: locator.click: Timeout 15000ms exceeded. waiting for getByRole('button', { name: 'Clear all filters' }) | LOCATOR |
| TC-EVENTHUB-010 | tests/ui/events.spec.ts | Valid scenarios | EventsPage, EventDetailsPage | Passed | - | - |
| TC-EVENTHUB-011 | tests/api/events.spec.ts | Valid scenarios | - (authApi fixture) | Passed | - | - |

Notes:
- TC-EVENTHUB-009 failed because of a fault injected on purpose to try the healer. `EventsPage.clearFiltersButton()` was changed to look for "Clear all filters". The app's button is "Clear filters" (SCRUM-7 REQ-EVENTHUB-10, and seen by the generator on 2026-11-30).
- A first attempt removed the wait before counting the full list (the suggested TIMING fault for EH-02). That test still passed, because `EventsPage.goto()` already waits for the page, so the wait was put back.
- Run with `npx playwright test --grep "@SCRUM-7\b" --retries=0`, 1 worker, chromium. Failure evidence is in `traces/`.
