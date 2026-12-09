# Run results: SCRUM-16
Status: APPROVED
Run: 2026-12-08_22-32-34   Test cases from: analysis/2026-12-08_22-28-23
Date: 2026-12-08   Passed: 5   Failed: 0
Regression smoke (other stories): 13 passed, 0 failed

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-SCRUM-16-001 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | PASSED | | |
| TC-SCRUM-16-002 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | PASSED | | |
| TC-SCRUM-16-004 | tests/ui/events.spec.ts | Valid scenarios | EventsPage | PASSED | | |
| TC-SCRUM-16-006 | tests/ui/events.spec.ts | Invalid scenarios | EventsPage | PASSED | | |
| TC-SCRUM-16-011 | tests/api/events.spec.ts | Valid scenarios | (api fixture `authApi`) | PASSED | | |

## Not added again (already covered by an existing test in the same module)
These were not run under `@SCRUM-16`. They keep their own story tags.

| Test case | Covered by | Module file |
|---|---|---|
| TC-SCRUM-16-003 search by title keyword | TC-EVENTHUB-005 (SCRUM-7): unique title keyword shows only that event | tests/ui/events.spec.ts |
| TC-SCRUM-16-005 results update after typing stops | TC-EVENTHUB-005 (SCRUM-7): fills the search box with no Enter or click, then results update | tests/ui/events.spec.ts |
| TC-SCRUM-16-007 search kept in URL, survives reload | TC-EVENTHUB-008 (SCRUM-7): checks `search=<keyword>` in the URL and the same result after reload | tests/ui/events.spec.ts |
| TC-SCRUM-16-008 Clear filters restores the full list | TC-EVENTHUB-009 (SCRUM-7): search, then "Clear filters", then the full count is back | tests/ui/events.spec.ts |
| TC-SCRUM-16-009 filter by city | TC-SCRUM-13-006 | tests/api/events.spec.ts |
| TC-SCRUM-16-010 filter by category | TC-SCRUM-13-005 | tests/api/events.spec.ts |
| TC-SCRUM-16-012 pagination fields | TC-SCRUM-13-007 | tests/api/events.spec.ts |
| TC-SCRUM-16-013 API search by title | TC-SCRUM-13-004 | tests/api/events.spec.ts |
| TC-SCRUM-16-014 no token → 401 | TC-SCRUM-12-011 | tests/api/events.spec.ts |
| TC-SCRUM-16-015 bad token → 401 | TC-SCRUM-12-012 | tests/api/events.spec.ts |

## Notes
- The generator explored the signed-in `/events` page through a temporary seed (`tests/_draft/seed-scrum16.spec.ts`, deleted). It signed in with the `.env` user through the fixtures. It created no data.
- TC-SCRUM-16-004 uses the search box and card locators that SCRUM-7 already recorded. It creates its own event through the API, with a unique venue `QA16Arena<stamp>`, and deletes it in `afterEach`. `createEvent()` in `tests/ui/events.spec.ts` got an optional `venue` argument. The default is unchanged.
- Date, location and price on a card have no role, label or test id. The generator matched them by their text format (`EventsPage.cardDate/cardLocation/cardPrice`). The card shows one location string, "<venue>, <city>", so TC-001 checks that string for the city.
- TC-SCRUM-16-001 only checks that events are listed. It doesn't check that their dates are in the future: cards show no year, and the 3 featured events are past-dated (PDF finding 2, see 01 notes).
- TC-SCRUM-16-002: the account had 8 events, so the 12-per-page limit wasn't really put under load.
- TC-SCRUM-16-006: the page always has one empty `role=alert` (route announcer). The "no error" check ignores alerts with no text.
- `@smoke`: TC-SCRUM-16-001 only.
