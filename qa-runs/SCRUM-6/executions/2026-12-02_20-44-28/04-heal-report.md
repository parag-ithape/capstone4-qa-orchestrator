# Heal report: SCRUM-6 (run 2026-12-02_20-44-28)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-008 | LOCATOR | 1 | healed (3/3 passes) | `pages/NavBar.ts` `manageEvents()`: link name 'Manage All Events' -> 'Manage Events', exact: true (fix from memory, run SCRUM-6/2026-11-30_21-18-44) | No |

```
PASS heal/config_messages.config.ts.before -> heal/config_messages.config.ts.after (config/messages.config.ts)
PASS heal/pages_NavBar.ts.before -> heal/pages_NavBar.ts.after (pages/NavBar.ts)
PASS heal/tests_ui_navigation.spec.ts.before -> heal/tests_ui_navigation.spec.ts.after (tests/ui/navigation.spec.ts)
PASS TC-EVENTHUB-008 (tests/ui/navigation.spec.ts): 1 attempt
Result: PASS
```

### TC-EVENTHUB-008 diff (`pages/NavBar.ts`)

```diff
@@ -18 +18 @@
-  manageEvents(): Locator { return this.root().getByRole('link', { name: 'Manage All Events' }); }
+  manageEvents(): Locator { return this.root().getByRole('link', { name: 'Manage Events', exact: true }); }
```

Evidence: `traces/ui-navigation-Navigation-V-a86c8--Events-and-Manage-Bookings-chromium/error-context.md` shows link "Manage Events" in the open Admin menu; REQ-EVENTHUB-08 also names it "Manage Events".
Other tests using NavBar (`tests/ui/navigation.spec.ts`, `tests/ui/login.spec.ts`): 8 passed.

No regression failures in 03.

## Bug drafts

None (no APP_BUG failures).
