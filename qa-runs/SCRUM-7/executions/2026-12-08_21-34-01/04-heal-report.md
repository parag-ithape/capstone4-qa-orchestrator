# Heal report: SCRUM-7 (run 2026-12-08_21-34-01)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-001 | LOCATOR | 1 | healed (3/3 passed) | `pages/AdminEventsPage.ts` path `/admin/event` -> `/admin/events` | No |
| TC-EVENTHUB-004 | LOCATOR | 1 | healed (3/3 passed) | same fix (shared page object) | No |
| TC-EVENTHUB-002 | LOCATOR | 1 | healed (3/3 passed) | same fix (shared page object) | No |
| TC-EVENTHUB-003 | LOCATOR | 1 | healed (3/3 passed) | same fix (shared page object) | No |

No regression failures in 03.

check-heal-diff (`--save-after`):
```
PASS heal/config_messages.config.ts.before -> heal/config_messages.config.ts.after (config/messages.config.ts)
PASS heal/pages_AdminEventsPage.ts.before -> heal/pages_AdminEventsPage.ts.after (pages/AdminEventsPage.ts)
PASS heal/pages_BasePage.ts.before -> heal/pages_BasePage.ts.after (pages/BasePage.ts)
PASS heal/pages_BookingsPage.ts.before -> heal/pages_BookingsPage.ts.after (pages/BookingsPage.ts)
PASS heal/pages_EventDetailsPage.ts.before -> heal/pages_EventDetailsPage.ts.after (pages/EventDetailsPage.ts)
PASS heal/pages_EventsPage.ts.before -> heal/pages_EventsPage.ts.after (pages/EventsPage.ts)
PASS heal/pages_flows.ts.before -> heal/pages_flows.ts.after (pages/flows.ts)
PASS heal/tests_ui_events.spec.ts.before -> heal/tests_ui_events.spec.ts.after (tests/ui/events.spec.ts)
PASS TC-EVENTHUB-001 (tests/ui/events.spec.ts): 1 attempt
PASS TC-EVENTHUB-004 (tests/ui/events.spec.ts): 1 attempt
PASS TC-EVENTHUB-002 (tests/ui/events.spec.ts): 1 attempt
PASS TC-EVENTHUB-003 (tests/ui/events.spec.ts): 1 attempt
Result: PASS
```

Rerun after heal: 11 passed, 0 failed

## Diff (TC-EVENTHUB-001, -002, -003, -004)

Evidence: every `error-context.md` in `traces/` shows a Next.js 404 page after `AdminEventsPage.goto()`. 01-requirements REQ-EVENTHUB-01 and the 02 test-case steps give the page as `/admin/events`.

```diff
--- pages/AdminEventsPage.ts (before)
+++ pages/AdminEventsPage.ts (after)
@@ -19 +19 @@
-  readonly path = '/admin/event';
+  readonly path = '/admin/events';
```

## Other tests using AdminEventsPage (not part of this heal)

`AdminEventsPage` changed, so I also ran the other tests in `tests/ui/events.spec.ts` (`--grep-invert "@SCRUM-7\b"`). 11 passed and 3 failed. None of the 3 failures comes from the path fix, because each of those tests reached the admin page.
- TC-SCRUM10-003, TC-SCRUM10-014: `apiRequestContext.delete: socket hang up (ECONNRESET)` in `afterEach` cleanup (`events.spec.ts:17`). This is a network reset from the sandbox API.
- TC-SCRUM10-006: the dialog "Delete this event?" opens, but its text is "This will permanently delete the event and all associated bookings. This cannot be undone." and the test expects `messages.events.deleteWarning` = "This action cannot be undone." (SCRUM-10 REQ-SCRUM10-06). Healing must not change the expected text. A human should decide whether this is an app change or a requirement mismatch for SCRUM-10.

## Bug drafts

None. No SCRUM-7 failure has the final cause APP_BUG.
