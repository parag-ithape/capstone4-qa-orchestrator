# SCRUM-11: EH-06: Manage bookings and reset the sandbox

- Key: SCRUM-11
- Type: Story
- Status: To Do
- Priority: Medium
- Labels: UI, eventhub
- Fetched: 2026-12-04 (read only)

## Description
Type: UI
Priority: Medium
Story: As a logged-in user I want to review all bookings and reset my data so that every test run starts clean.
Preconditions: a custom event with three bookings made through the API.

## Acceptance criteria
1. Admin > Manage Bookings shows "3 total bookings" with each booking's reference, event, customer, tickets, total, status and booking date
2. The status filter (All Statuses, Confirmed, Cancelled) shows only matching bookings; no match shows "No bookings found"
3. "View" opens that booking's details page
4. "Cancel" asks for confirmation, then shows "Booking cancelled" and the total drops to 2
5. On My Bookings, "Clear all bookings" opens the browser dialog "Clear all your bookings? This cannot be undone."; accepting it leaves "No bookings yet"
6. With 9 bookings, making a 10th replaces the oldest one; the count stays at 9

Cleanup: clear all bookings and delete the event through the API.
