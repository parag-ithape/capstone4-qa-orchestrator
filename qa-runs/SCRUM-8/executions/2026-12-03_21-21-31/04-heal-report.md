# Heal report: SCRUM-8 (run 2026-12-03_21-21-31)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-SCRUM8-013 | LOCATOR | 1 | healed (3/3 passes with --repeat-each=3) | `pages/EventsPage.ts` `soldOutBadge()`: picks the SOLD OUT badge span instead of matching both SOLD OUT texts on the card | yes: review the CSS-class locator (see below) |
| TC-SCRUM8-005 | UNKNOWN | 0 | not healed (cause not healable) | nothing | yes: requirement says "$price x N tickets" (letter x); the app writes "$100 × 3 tickets" (U+00D7). Decide: app bug, or fix the requirement wording and the test case |

Check (`node tools/check-heal-diff.mjs SCRUM-8 2026-12-03_21-21-31 --save-after`):
```
PASS heal/config_messages.config.ts.before -> heal/config_messages.config.ts.after (config/messages.config.ts)
PASS heal/pages_EventDetailsPage.ts.before -> heal/pages_EventDetailsPage.ts.after (pages/EventDetailsPage.ts)
PASS heal/pages_EventsPage.ts.before -> heal/pages_EventsPage.ts.after (pages/EventsPage.ts)
PASS heal/tests_ui_bookings.spec.ts.before -> heal/tests_ui_bookings.spec.ts.after (tests/ui/bookings.spec.ts)
PASS TC-SCRUM8-013 (tests/ui/bookings.spec.ts): 1 attempt
Result: PASS
```

Rerun after heal: 12 passed, 1 failed (TC-SCRUM8-005)

Other tests that use the changed page object: `tests/ui/events.spec.ts` 10 passed; TC-SCRUM8-001 passed in the rerun.

## Diff: TC-SCRUM8-013 (`pages/EventsPage.ts`)
```diff
-  soldOutBadge(title: string): Locator { return this.card(title).getByText('SOLD OUT', { exact: true }); }
+  soldOutBadge(title: string): Locator { return this.card(title).locator('span.bg-red-600').filter({ hasText: 'SOLD OUT' }); }
```
The card shows "SOLD OUT" twice (a badge `span.bg-red-600 … rounded-full` and a small label `span.text-xs text-red-600`). Neither has a role,
label or test id, so the healer used the badge's CSS class (allowed by AUTOMATION.md §4 as the last option). It breaks if that class is renamed.
No `expect()` line, no test file and no `messages.config.ts` line changed.

## Notes
- TC-SCRUM8-005 is left failing on purpose (CLAUDE.md rule 7: healing never changes an `expect()` or `messages.config.ts`). No bug draft,
  because the final cause is not APP_BUG yet; if the reviewer decides it is an app bug, a draft can be added.
- While healing, the healer ran the whole of `tests/ui/bookings.spec.ts` once and saw two SCRUM-9 tests fail (TC-SCRUM9-005: the app shows
  "Checking your refund eligibility…" with a Unicode ellipsis, the requirement says "..."; TC-SCRUM9-013: "Back to My Bookings" link not found
  in 15 s). They are not part of this story or of the @smoke regression (8/8 passed in 03), and nothing in this heal touches their page objects. Worth a SCRUM-9 rerun.
