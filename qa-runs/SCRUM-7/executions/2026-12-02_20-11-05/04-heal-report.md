# Heal report: SCRUM-7 (run 2026-12-02_20-11-05)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-004 | LOCATOR | 1 | Healed (3/3 passes with --repeat-each=3) | `pages/AdminEventsPage.ts` `row()`: test id `events-table-row` → `event-table-row` | No |
| TC-EVENTHUB-008 | ENVIRONMENT | 0 | Not healed (not healable) | Nothing. The cleanup `DELETE /api/events/83851` got ECONNRESET from the sandbox API | Yes: check whether event 83851 still exists in the sandbox; TC-EVENTHUB-008 passed in the full `events.spec.ts` rerun after healing |

check-heal-diff (--save-after):
```
PASS heal/config_messages.config.ts.before -> heal/config_messages.config.ts.after (config/messages.config.ts)
PASS heal/pages_AdminEventsPage.ts.before -> heal/pages_AdminEventsPage.ts.after (pages/AdminEventsPage.ts)
PASS heal/pages_BasePage.ts.before -> heal/pages_BasePage.ts.after (pages/BasePage.ts)
PASS heal/tests_ui_events.spec.ts.before -> heal/tests_ui_events.spec.ts.after (tests/ui/events.spec.ts)
PASS TC-EVENTHUB-004 (tests/ui/events.spec.ts): 1 attempt
Result: PASS
```

Other tests that use `AdminEventsPage`: only `tests/ui/events.spec.ts`. All 10 `@SCRUM-7` tests in it passed after the fix.

## Diff: TC-EVENTHUB-004

```diff
--- pages/AdminEventsPage.ts (before)
+++ pages/AdminEventsPage.ts (after)
@@ -39 +39 @@
-  row(title: string): Locator { return this.page.getByTestId('events-table-row').filter({ hasText: title }); }
+  row(title: string): Locator { return this.page.getByTestId('event-table-row').filter({ hasText: title }); }
```
Evidence: the DOM of the rows in `traces/ui-events-Events-Valid-sce-b0593…/trace.zip` has `data-testid="event-table-row"`. No `expect()`, test file or `messages.config.ts` was changed.

## Bug drafts

None. No failure has final cause APP_BUG.
