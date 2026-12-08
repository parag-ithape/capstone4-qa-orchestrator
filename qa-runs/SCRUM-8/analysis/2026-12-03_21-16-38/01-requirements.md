# Requirements: SCRUM-8

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-8 – EH-03: Book a ticket
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-8.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (EH-03 section p.3, overview p.1, test-data rules p.6, page map p.7, validation rules p.8, findings p.9)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM8-01 | "Book Now" on an event card opens that event's page (/events/{id}) | UI | High | SCRUM-8 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC1 |
| REQ-SCRUM8-02 | The ticket quantity - / + stepper starts at 1 | UI | High | SCRUM-8 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC1 |
| REQ-SCRUM8-03 | The stepper stops at "(max N)", where N is the lower of 10 and the seats left | UI | High | SCRUM-8 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC1, p.8 validation rules |
| REQ-SCRUM8-04 | The booking summary shows "$price x N tickets" | UI | High | SCRUM-8 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC2 |
| REQ-SCRUM8-05 | The summary Total equals price x quantity | UI | High | SCRUM-8 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC2 |
| REQ-SCRUM8-06 | Submitting with an invalid name shows "Name must be at least 2 chars" | UI | High | SCRUM-8 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC3, p.8 validation rules |
| REQ-SCRUM8-07 | Submitting with an invalid email shows "Enter a valid email" | UI | High | SCRUM-8 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC3 |
| REQ-SCRUM8-08 | Submitting with an invalid phone shows "Enter a valid 10-digit phone" | UI | High | SCRUM-8 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC3, p.8 validation rules |
| REQ-SCRUM8-09 | A valid booking shows "Booking Confirmed!" with a Booking Ref, the customer, the ticket count and the total | UI | High | SCRUM-8 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC4 |
| REQ-SCRUM8-10 | "View My Bookings" shows a booking card with the same Booking Ref and total | UI | High | SCRUM-8 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC5 |
| REQ-SCRUM8-11 | Back on the event page, the available seats dropped by the quantity booked | UI | High | SCRUM-8 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC6 |
| REQ-SCRUM8-12 | An event with 0 seats left shows "SOLD OUT" and cannot be booked | UI | High | SCRUM-8 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-03 AC7 |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-8 | yes | no | API is used only for setup and cleanup (create event, delete event); no endpoint, status code or response field is a check in the story, so no API requirements |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| 1 | Format of the Booking Ref on the confirmation | Swagger / API docs (quoted in SCRUM-8 AC4 and EventHub Requirements – EH-01 to EH-10.pdf p.9 finding 7): EVT-XXXXXX | Live app (quoted in SCRUM-8 AC4 and EventHub Requirements – EH-01 to EH-10.pdf p.9 finding 7): "Q-7UY9UJ" (prefix + 6-character code) | |

## Notes from the sources (not requirements)
- Preconditions: logged in; a custom event created through the API with a known price and 20 seats. Featured events (isStatic) are shared, read-only and have only ~8 seats left, so book only against events the test creates (SCRUM-8; EventHub Requirements – EH-01 to EH-10.pdf p.6).
- Cleanup: delete the event through the API; its bookings are deleted with it (SCRUM-8; EventHub Requirements – EH-01 to EH-10.pdf p.6).
- Account limits: 9 bookings and 6 custom events per account; one more silently replaces the oldest (EventHub Requirements – EH-01 to EH-10.pdf p.6).
- Test IDs from the page map: event-card, book-now-btn (/events); customer-email, Full Name, Phone Number, - / + stepper, Confirm Booking (/events/{id}); booking-card, booking-id (/bookings) (EventHub Requirements – EH-01 to EH-10.pdf p.7).
- Test plan flags a changed locator (Book Now) as the planned fault for EH-03 (EventHub Requirements – EH-01 to EH-10.pdf p.1).
- Open question in the doc: is the bookingRef prefix the event title's first letter? Not confirmed, so not a requirement (EventHub Requirements – EH-01 to EH-10.pdf p.9).
- Doc findings that touch this story: price comes back as a string ("500") (finding 1); featured events are dated in the past but still bookable (finding 2) (EventHub Requirements – EH-01 to EH-10.pdf p.9).
- Web app: not checked in this run (the playwright-test browser needs a test setup first); nothing from the live app was added.
