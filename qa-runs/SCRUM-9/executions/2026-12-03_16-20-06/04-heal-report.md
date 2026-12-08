# Heal report: SCRUM-9 (run 2026-12-03_16-20-06)
Status: APPROVED

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-SCRUM9-005 | APP_BUG | 0 | not healed (app bug) | nothing | yes: decide whether REQ-SCRUM9-05 ("...") or the app ("…") is correct; file the bug draft below if the requirement is correct |
| TC-SCRUM9-013 | APP_BUG | 0 | not healed (app bug) | nothing | yes: decide whether REQ-SCRUM9-13 ("<- Back to My Bookings") or the app ("View My Bookings") is correct; file the bug draft below if the requirement is correct |

## Regression failures
| Regression TC-ID | Story | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-005 | SCRUM-7 | ENVIRONMENT | 0 | not healed (environment) | nothing | yes: rerun; `DELETE /events/{id}` in afterEach got ECONNRESET from the sandbox API, the test's own steps passed |

No test had a healable cause (LOCATOR, TIMING, TEST_DATA), so the healer was not run and no file was changed. No diffs to show.

check-heal-diff (`--save-after`):
```
No heal/*.before files in this run: nothing to compare.
Heal attempts (max 3, from memory/heal-memory.json): none recorded for this run
Result: PASS
```

## Bug drafts

### Bug: Refund check spinner text uses "…" instead of "..." on the booking details page
Story / requirement: SCRUM-9 / REQ-SCRUM9-05   Test: TC-SCRUM9-005 (tests/ui/bookings.spec.ts)
Environment: https://eventhub.rahulshettyacademy.com, chromium, 2026-12-03
Steps:
1. Precondition: logged in with the test account; a custom event (unique title, price 100, 20 seats) with one 1-ticket booking made through the API.
2. Open the booking details page (/bookings/{id}).
3. Click "Check eligibility for refund?".
4. Right after the click, read the refund-spinner text.
5. Wait for refund-result to appear.
Expected: Clicking "Check eligibility for refund?" shows "Checking your refund eligibility..." for about 4 seconds before the result appears (source: SCRUM-9 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC3, p.1 Story index)
Actual: The refund-spinner shows "Checking your refund eligibility…" with a single ellipsis character (U+2026) instead of three dots, so the text does not match. The spinner and the result otherwise appear as expected.
Evidence: traces/ui-bookings-Bookings-Valid-78be0-g-message-before-the-result-chromium/test-failed-1.png, traces/ui-bookings-Bookings-Valid-78be0-g-message-before-the-result-chromium/trace.zip

### Bug: "Booking not found" page has no "<- Back to My Bookings" control
Story / requirement: SCRUM-9 / REQ-SCRUM9-13   Test: TC-SCRUM9-013 (tests/ui/bookings.spec.ts)
Environment: https://eventhub.rahulshettyacademy.com, chromium, 2026-12-03
Steps:
1. Precondition: logged in with the test account; a custom event (unique title, price 100, 20 seats) with one 3-ticket booking made through the API.
2. Cancel the 3-ticket booking from /bookings ("Cancel Booking", "Yes, cancel it") and open its /bookings/{id} URL ("Booking not found" is shown).
3. Click "<- Back to My Bookings".
Expected: On the "Booking not found" page, "<- Back to My Bookings" returns to the My Bookings list (source: SCRUM-9 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC7)
Actual: "Booking not found" is shown, but there is no "Back to My Bookings" control (`locator.click: Timeout 15000ms exceeded — waiting for getByText(/Back to My Bookings/)`). The page shows "This booking doesn't exist or may have been cancelled." and a "View My Bookings" button instead.
Evidence: traces/ui-bookings-Bookings-Inval-49018-ookings-returns-to-the-list-chromium/test-failed-1.png, traces/ui-bookings-Bookings-Inval-49018-ookings-returns-to-the-list-chromium/trace.zip
