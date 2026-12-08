# Heal report: SCRUM-7 (run 2026-12-02_20-36-56)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-007 | UNKNOWN | 0 | Not healed (cause not LOCATOR/TIMING/TEST_DATA) | Nothing | Yes: `config/messages.config.ts:53` has `noEventsFound: 'No matching events found'`, but REQ-EVENTHUB-08 (SCRUM-7 AC5; EH-02 AC5 p.3; web app) and the app say "No events found". Healing may not change `messages.config.ts` (rule 7); a human needs to set it back to the requirement text. |

```
check-heal-diff: SCRUM-7/2026-12-02_20-36-56

No heal/*.before files in this run: nothing to compare.

Heal attempts (max 3, from memory/heal-memory.json):
  none recorded for this run

Result: PASS
```

No tests were healed, so there are no diffs. 03 has no regression failures.

## Bug drafts

None. No failure has final cause APP_BUG: the app matches the requirement, and the expected text in the test config is wrong.
