# Heal report: SCRUM-7 (run 2026-11-30_16-56-38)
Status: Approved

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-009 | LOCATOR | 2 | Healed (3/3 passes) | `pages/EventsPage.ts` `clearFiltersButton()`: button name "Clear all filters" → "Clear filters" | No |

Healed: 1   Not healed: 0   App bugs: 0

## TC-EVENTHUB-009
- Attempt 1 (fail, nothing changed): the healer's MCP test runner still had the old `API_BASE_URL` from before `.env` was fixed. The `authApi` login returned 404 and the test never reached the locator. Run from the CLI, the test failed only on the locator.
- Attempt 2 (pass): the name was taken from the failure snapshot (`error-context.md`: `button "Clear filters"`).
- Checks: no `expect(` line changed, `support/messages.ts` unchanged, no `skip`/`fixme` added (diff against `heal/*.before`).
- Other tests that use `EventsPage` (`tests/ui/events.spec.ts`, all 10 UI tests): 10 passed.
- `--grep TC-EVENTHUB-009 --repeat-each=3 --retries=0`: 3 passed.
- This failure was injected on purpose to try the healer (see `03-run-results.md`). The fix puts back the locator the generator recorded.

```diff
--- heal/EventsPage.ts.before
+++ pages/EventsPage.ts
@@ -18 +18 @@
-  clearFiltersButton(): Locator { return this.page.getByRole('button', { name: 'Clear all filters' }); }
+  clearFiltersButton(): Locator { return this.page.getByRole('button', { name: 'Clear filters' }); }
```

Note for the team: the `playwright-test` MCP server reads `.env` only when it starts. After changing `.env`, restart it with `/mcp`, or the healer and generator keep using the old values.
