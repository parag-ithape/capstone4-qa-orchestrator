# Heal report: SCRUM-7 (run 2026-12-02_20-24-21)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-007 | TEST_DATA | 1 | Healed (3/3 passes with --repeat-each=3 --retries=0) | `config/testData.config.ts` `data.events.nonMatchingCity` 'Pune' → 'Mumbai' | No |

check-heal-diff (`--save-after`):
```
PASS heal/config_messages.config.ts.before -> heal/config_messages.config.ts.after (config/messages.config.ts)
PASS heal/config_testData.config.ts.before -> heal/config_testData.config.ts.after (config/testData.config.ts)
PASS heal/pages_EventsPage.ts.before -> heal/pages_EventsPage.ts.after (pages/EventsPage.ts)
PASS heal/tests_ui_events.spec.ts.before -> heal/tests_ui_events.spec.ts.after (tests/ui/events.spec.ts)
PASS TC-EVENTHUB-007 (tests/ui/events.spec.ts): 1 attempt
Result: PASS
```

### TC-EVENTHUB-007 diff
```diff
--- config/testData.config.ts (before)
+++ config/testData.config.ts (after)
@@ -29 +29 @@
-    nonMatchingCity: 'Pune', // TC-EVENTHUB-007
+    nonMatchingCity: 'Mumbai', // TC-EVENTHUB-007
```
The event is created in Pune (`data.events.default.city`), so filtering by Pune still matched it. Test case 2.3 step 2 asks for a non-matching city such as Mumbai. No page object, test or `expect()` changed. `nonMatchingCity` is used only by TC-EVENTHUB-007 (`tests/ui/events.spec.ts:291`).

Note: the healer agent's full-file run (not the heal check) also had TC-EVENTHUB-002 fail with `page.goto` timing out after 30s on `/admin/events`. That test passed in this run's results and the failure isn't related to this change. It looks like the sandbox was slow (ENVIRONMENT). Nothing was healed for it.
