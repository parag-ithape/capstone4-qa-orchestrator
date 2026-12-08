# Heal report: SCRUM-6 (run 2026-11-30_21-18-44)
Status: Approved

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-008 | LOCATOR | 1 | healed (3/3 passes with --repeat-each=3 --retries=0) | `pages/NavBar.ts` `manageEvents()`: link name "Manage All Events" → "Manage Events" (`exact: true`) | No |

No APP_BUG, ENVIRONMENT or UNKNOWN failures in this run. No fix from `memory/heal-memory.json` applied (no earlier entry for this error + test).
Other tests that use `NavBar` (`tests/ui/login.spec.ts`, `tests/ui/navigation.spec.ts`): 8/8 passed after the fix.

check-heal-diff (--save-after):
```
PASS heal/pages_LoginPage.ts.before -> heal/pages_LoginPage.ts.after (pages/LoginPage.ts)
PASS heal/pages_NavBar.ts.before -> heal/pages_NavBar.ts.after (pages/NavBar.ts)
PASS heal/pages_RegisterPage.ts.before -> heal/pages_RegisterPage.ts.after (pages/RegisterPage.ts)
PASS heal/pages_flows.ts.before -> heal/pages_flows.ts.after (pages/flows.ts)
PASS heal/support_messages.ts.before -> heal/support_messages.ts.after (support/messages.ts)
PASS heal/tests_ui_navigation.spec.ts.before -> heal/tests_ui_navigation.spec.ts.after (tests/ui/navigation.spec.ts)
PASS TC-EVENTHUB-008 (tests/ui/navigation.spec.ts): 1 attempt
Result: PASS
```

## TC-EVENTHUB-008 diff
```diff
--- pages/NavBar.ts (before)
+++ pages/NavBar.ts (after)
@@ -18 +18 @@
-  manageEvents(): Locator { return this.root().getByRole('link', { name: 'Manage All Events' }); }
+  manageEvents(): Locator { return this.root().getByRole('link', { name: 'Manage Events', exact: true }); }
```
Evidence: `traces/ui-navigation-Navigation-V-a86c8--Events-and-Manage-Bookings-chromium/error-context.md` shows `link "Manage Events"` (/admin/events) in the nav; REQ-EVENTHUB-08 says "Manage Events".
