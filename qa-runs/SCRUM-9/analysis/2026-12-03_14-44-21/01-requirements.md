# Requirements: SCRUM-9

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-9 (EH-04 Check refund eligibility and cancel a booking)
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-9.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (web app not checked, see Notes)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM9-01 | My Bookings (/bookings) lists both bookings (1 ticket and 3 tickets) as cards, each showing booking ID, event and total | UI | High | SCRUM-9 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC1, p.7 UI reference (/bookings) |
| REQ-SCRUM9-02 | "View Details" on a booking card opens /bookings/{id} | UI | High | SCRUM-9 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC2, p.7 UI reference |
| REQ-SCRUM9-03 | The booking details page shows Event Details, Customer Details, Payment Summary and Booking Information (Booked on, Booking ID) | UI | High | SCRUM-9 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC2 |
| REQ-SCRUM9-04 | Payment Summary shows "Total Paid" equal to price x tickets | UI | High | SCRUM-9 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC2 |
| REQ-SCRUM9-05 | Clicking "Check eligibility for refund?" shows "Checking your refund eligibility..." for about 4 seconds before the result appears | UI | High | SCRUM-9 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC3, p.1 Story index (4 s refund check) |
| REQ-SCRUM9-06 | On the 1-ticket booking, the refund check ends with "Eligible for refund. Single-ticket bookings qualify for a full refund." | UI | High | SCRUM-9 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC3 |
| REQ-SCRUM9-07 | On the 3-ticket booking, the refund check ends with "Not eligible for refund. Group bookings (3 tickets) are non-refundable." | UI | High | SCRUM-9 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-04 AC4 |
| REQ-SCRUM9-08 | On the 3-ticket booking, "Cancel Booking" asks for confirmation with "This action cannot be undone." | UI | High | SCRUM-9 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.3–4 EH-04 AC5 |
| REQ-SCRUM9-09 | Confirming with "Yes, cancel it" shows "Booking cancelled successfully" | UI | High | SCRUM-9 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC5 |
| REQ-SCRUM9-10 | After cancelling, the cancelled booking is no longer listed in My Bookings | UI | High | SCRUM-9 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC6 |
| REQ-SCRUM9-11 | After cancelling the 3-ticket booking, the event's available seats go back up by 3 | UI | High | SCRUM-9 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC6, p.9 (seats 19 → 20 on cancel confirmed through the API) |
| REQ-SCRUM9-12 | Opening the cancelled booking's URL (/bookings/{id}) shows "Booking not found" | UI | High | SCRUM-9 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC7 |
| REQ-SCRUM9-13 | On the "Booking not found" page, "<- Back to My Bookings" returns to the My Bookings list | UI | High | SCRUM-9 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-04 AC7 |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-9 | yes | no | API is used only for setup (event + 2 bookings) and cleanup, with no endpoint, status code or response field to check, so no API requirements. Cancel/404 through the API belongs to EH-10. |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| – | None. SCRUM-9 and PDF EH-04 say the same thing word for word. | | | |

## Notes from the sources (not requirements)
- Preconditions: logged in; a custom event with two bookings made through the API, one for 1 ticket and one for 3 tickets (SCRUM-9; PDF p.3).
- Cleanup: delete the event through the API; its bookings are deleted with it (SCRUM-9; PDF p.6).
- Limits: 9 bookings and 6 custom events per account; past the limit the oldest is silently replaced. Give the event a unique title (PDF p.6).
- Book only against events the test creates. Featured events are shared and have few seats (PDF p.6).
- Success messages are toasts that close after 4.5 s, so assert "Booking cancelled successfully" right after the action (PDF p.7).
- The refund check takes about 4 s. Use a web-first assertion on the result with a long enough timeout, not a fixed wait (PDF p.1 suggested fault: Timing, 4 s refund check).
- Test IDs from the UI reference: `booking-card`, `booking-id`, `cancel-booking-btn`, `confirm-dialog-yes` (/bookings); `check-refund-btn`, `refund-spinner`, `refund-result` (/bookings/{id}) (PDF p.7).
- Finding 6: cancel permanently deletes the booking (GET then returns 404). This matches AC6/AC7 here. Its effect on the Manage Bookings "Cancelled" filter belongs to EH-06 (PDF p.9).
- Finding 1: price and totalPrice come back from the API as strings ("500"). Compare totals as numbers when checking "Total Paid" (PDF p.9).
- Web app: not checked on 2026-12-03. The saved login (`.auth/user-0.json`) couldn't be loaded into the MCP browser, which landed on /login. The details page also needs a booking, and this phase doesn't create one. So screen texts such as "<- Back to My Bookings" (could be "←" in the app) haven't been checked against the live app.
