# SCRUM-9: EH-04: Check refund eligibility and cancel a booking

- Key: SCRUM-9
- Status: To Do
- Type: Story · Priority: High · Labels: UI, eventhub
- Fetched: 2026-12-03 via atlassian MCP (read only)

## Description
Type: UI
Priority: High
Story: As a logged-in user I want to see a booking's details, check whether it is refundable and cancel it so that I can free seats I no longer need.
Preconditions: a custom event with two bookings made through the API, one for 1 ticket and one for 3 tickets.

## Acceptance criteria
1. My Bookings lists both bookings as cards with booking ID, event and total
2. "View Details" opens /bookings/{id} with Event Details, Customer Details, Payment Summary ("Total Paid" = price x tickets) and Booking Information (Booked on, Booking ID)
3. On the 1-ticket booking, "Check eligibility for refund?" shows "Checking your refund eligibility..." for about 4 seconds, then "Eligible for refund. Single-ticket bookings qualify for a full refund."
4. On the 3-ticket booking, the same check ends with "Not eligible for refund. Group bookings (3 tickets) are non-refundable."
5. On the 3-ticket booking, "Cancel Booking" asks for confirmation ("This action cannot be undone."); "Yes, cancel it" shows "Booking cancelled successfully"
6. The cancelled booking is gone from My Bookings, and the event's available seats go back up by 3
7. Opening the cancelled booking's URL shows "Booking not found"; "<- Back to My Bookings" returns to the list

Cleanup: delete the event through the API.
