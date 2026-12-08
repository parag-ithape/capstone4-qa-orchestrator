# SCRUM-7: EH-02: Create an event and find it

- Key: SCRUM-7
- Status: To Do
- Type: Story · Priority: High · Labels: UI, eventhub
- Fetched: 2026-11-30 via atlassian MCP (read only)

## Description
Type: UI
Priority: High
Story: As a logged-in user I want to add my own event and then find it by search and filters so that I can test bookings against data I control.
Preconditions: logged in; fewer than 6 custom events (otherwise the oldest is replaced).

## Acceptance criteria
1. Admin > Manage Events shows the "+ New Event" form with Title, Description, Category, City, Venue, Event Date & Time, Price ($), Total Seats and Image URL (optional)
2. Submitting the empty form shows "Title is required", "Venue is required", "City is required" and "Event date is required"; a past date shows "Must be a future date"
3. A valid event (unique title, Workshop, Pune, future date, 20 seats) shows "Event created!" and appears in the All Events table with seats 20/20
4. On Events, typing part of the title into "Search events, venues…" shows only that event (results update about 300 ms after typing stops)
5. Category Workshop plus City Pune still shows the event; a combination that doesn't match shows "No events found"
6. The filters are kept in the URL (search, category, city), so a reload shows the same results
7. "Clear filters" brings back the full list
8. Opening the event shows the same title, venue, city, date, "Price per ticket" and "20 / 20 seats"

Cleanup: delete the event through the API.
