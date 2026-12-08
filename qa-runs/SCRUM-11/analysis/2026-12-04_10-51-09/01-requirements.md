# Requirements: SCRUM-11

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-11 (EH-06 Manage bookings and reset the sandbox)
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-11.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (web app not checked, see Notes)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM11-01 | With three bookings, Admin > Manage Bookings shows "3 total bookings" | UI | Medium | SCRUM-11 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC1 |
| REQ-SCRUM11-02 | Each row in Manage Bookings shows the booking's reference, event, customer, tickets, total, status and booking date | UI | Medium | SCRUM-11 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC1 |
| REQ-SCRUM11-03 | The status filter offers All Statuses, Confirmed and Cancelled | UI | Medium | SCRUM-11 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC2, p.7 UI reference (/admin/bookings status select) |
| REQ-SCRUM11-04 | Choosing a status in the filter shows only bookings with that status | UI | Medium | SCRUM-11 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC2 |
| REQ-SCRUM11-05 | A filter with no matching bookings shows "No bookings found" | UI | Medium | SCRUM-11 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC2 |
| REQ-SCRUM11-06 | "View" on a booking in Manage Bookings opens that booking's details page | UI | Medium | SCRUM-11 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC3 |
| REQ-SCRUM11-07 | "Cancel" on a booking in Manage Bookings asks for confirmation | UI | Medium | SCRUM-11 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC4 |
| REQ-SCRUM11-08 | Confirming the cancel shows "Booking cancelled" | UI | Medium | SCRUM-11 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC4 |
| REQ-SCRUM11-09 | After the cancel, the total drops from 3 to 2 bookings | UI | Medium | SCRUM-11 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC4 |
| REQ-SCRUM11-10 | On My Bookings, "Clear all bookings" opens the browser dialog "Clear all your bookings? This cannot be undone." | UI | Medium | SCRUM-11 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC5 |
| REQ-SCRUM11-11 | Accepting the clear-all dialog leaves My Bookings showing "No bookings yet" | UI | Medium | SCRUM-11 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC5, p.6 Sandbox rules (DELETE /bookings is the UI's "Clear all bookings") |
| REQ-SCRUM11-12 | With 9 bookings, making a 10th booking succeeds and the booking count stays at 9 | UI | Medium | SCRUM-11 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC6, p.6 Sandbox rules (limit 9 bookings, oldest replaced) |
| REQ-SCRUM11-13 | With 9 bookings, after making a 10th the oldest booking is gone | UI | Medium | SCRUM-11 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-06 AC6, p.6 Sandbox rules |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-11 | yes | no | API is used only for setup (custom event + 3 bookings) and cleanup (clear all bookings, delete event), with no endpoint, status code or response field to check, so no API requirements. DELETE /bookings and the 9-booking limit through the API belong to EH-10. |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| – | None. SCRUM-11 and PDF EH-06 (p.4) say the same thing word for word; the PDF's sandbox rules (p.6) and UI reference (p.7) agree with them. | | | |

## Notes from the sources (not requirements)
- Preconditions: a custom event with three bookings, made through the API (SCRUM-11; PDF p.4).
- Cleanup: clear all bookings and delete the event through the API (SCRUM-11; PDF p.4). DELETE /bookings is the UI's "Clear all bookings"; deleting an event also deletes its bookings (PDF p.6).
- Limits: 9 bookings per account; one more silently replaces the oldest (PDF p.6). The 10th-booking test needs a known starting set of exactly 9 bookings, and the event needs enough seats (quantity 1 to 10 per booking, PDF p.8).
- Book only against events the test creates. Featured events are shared and read-only, and two of them have only 8 seats left (PDF p.6).
- Success messages are toasts that close after 4.5 s, so assert "Booking cancelled" right after the action (PDF p.7).
- UI reference (PDF p.7): /admin/bookings is Manage Bookings, 15 per page, with the status select (All Statuses, Confirmed, Cancelled), View, Cancel and `confirm-dialog-yes`. /bookings is My Bookings, 10 per page, with `booking-card`, `booking-id`, `cancel-booking-btn`, `confirm-dialog-yes`, View Details and Clear all bookings.
- The clear-all confirmation is a native browser dialog (AC5), not the in-page `confirm-dialog-yes` dialog. The test has to accept it with a dialog handler. PDF p.1 lists "Timing (confirm dialog)" as the suggested phase-3 fault for EH-06.
- Finding 6 (PDF p.9): Cancel permanently deletes the booking (GET then returns 404), so the "Cancelled" status filter can never show anything. This fits AC2's "no match shows No bookings found" and AC4's total dropping to 2, so it isn't a conflict. Expect "Cancelled" to show "No bookings found".
- Open question (PDF p.9): when the 10th booking replaces the oldest, does that booking's event get its seats back? That's checked through the API in EH-10 AC6, not here.
- Finding 1 (PDF p.9): totals come back from the API as strings. Compare them as numbers if setup data is checked against the UI.
- Web app: not checked on 2026-12-04. The `playwright-test` MCP browser said "Must setup test before interacting with the page", so /admin/bookings and /bookings weren't opened. The texts "3 total bookings", "No bookings found", "Booking cancelled", "No bookings yet" and the dialog text haven't been checked against the live app.
