# Heal report: SCRUM-10 (run 2026-12-03_21-53-31)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-SCRUM10-006 | APP_BUG | 0 | not healed (app bug, not healable) | nothing | yes: decide whether the requirement ("This action cannot be undone.") or the app ("...This cannot be undone.") is correct |

No test had Likely cause LOCATOR, TIMING or TEST_DATA, so nothing was healed and no rerun was done.
No regression failures in 03 (9 passed, 0 failed).

Heal check (`node tools/check-heal-diff.mjs SCRUM-10 2026-12-03_21-53-31 --save-after`):
```
No heal/*.before files in this run: nothing to compare.
Heal attempts (max 3, from memory/heal-memory.json): none recorded for this run
Result: PASS
```

## Bug drafts

### Bug: Delete event dialog shows different warning text than specified (/admin/events)
Story / requirement: SCRUM-10 / REQ-SCRUM10-06   Test: TC-SCRUM10-006 (tests/ui/events.spec.ts)
Environment: https://eventhub.rahulshettyacademy.com, chromium, 2026-12-03
Steps:
1. Precondition: logged in; a custom event with a unique future-dated title and one booking, both created through the API.
2. Open /admin/events.
3. Click "Delete" (delete-event-btn) on the unique-title row.
Expected: A confirmation is shown with "This action cannot be undone." (source: SCRUM-10 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC3)
Actual: The "Delete this event?" dialog opens but says "This will permanently delete the event and all associated bookings. This cannot be undone."; the text "This action cannot be undone." is not found (traces/ui-events-Events-Valid-sce-25ef2-is-action-cannot-be-undone--chromium/error-context.md).
Evidence: traces/ui-events-Events-Valid-sce-25ef2-is-action-cannot-be-undone--chromium/test-failed-1.png, traces/ui-events-Events-Valid-sce-25ef2-is-action-cannot-be-undone--chromium/trace.zip
