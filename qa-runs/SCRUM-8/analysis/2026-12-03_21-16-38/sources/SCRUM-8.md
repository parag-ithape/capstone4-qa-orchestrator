# SCRUM-8: EH-03: Book a ticket

Status: To Do · Type: Story · Priority: High · Labels: UI, eventhub
Fetched (read only): 2026-12-03 from https://pratjadhav01temp01.atlassian.net/browse/SCRUM-8

## Description
Type: UI
Priority: High
Story: As a logged-in user I want to book tickets for an event so that I get a booking confirmation.
Preconditions: logged in; a custom event created through the API with a known price and 20 seats (featured events have only a few seats left).

## Acceptance criteria
1. User can select an event and quantity: "Book Now" on the event card opens the event page; the - / + stepper starts at 1 and stops at "(max N)", where N is the lower of 10 and the seats left
2. The summary shows "$price x N tickets" and a Total equal to price x quantity
3. Submitting with bad details shows "Name must be at least 2 chars", "Enter a valid email" and "Enter a valid 10-digit phone"
4. Booking shows a confirmation with booking ID: "Booking Confirmed!" with a Booking Ref (the live app returned "Q-7UY9UJ", not the documented EVT-XXXXXX; see finding 7), the customer, the ticket count and the total
5. Booking appears in My Bookings: "View My Bookings" shows a booking card with the same Booking Ref and total
6. Back on the event page, the available seats dropped by the quantity booked
7. An event with 0 seats left shows "SOLD OUT" and cannot be booked

Cleanup: delete the event through the API (its bookings are deleted with it).
