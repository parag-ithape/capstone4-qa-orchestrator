# SCRUM-13: EH-08: Events API - full lifecycle

- Key: SCRUM-13
- Status: To Do
- Type: Story, Priority: High
- Labels: API, eventhub

## Description
Type: API
Priority: High
Story: As an API client I want to create, read, update and delete events so that I can manage test data without the UI.
Preconditions: a valid token.

## Acceptance criteria
1. POST /events with all required fields returns 201, and availableSeats equals totalSeats
2. GET /events/{id} returns 200 with id, title, category, venue, city, eventDate, price, totalSeats, availableSeats and isStatic=false; price matches the value sent (the API returns it as a string)
3. GET /events?search=<title> returns it; category and city filters return only matching events; pagination has total, page, limit and totalPages
4. PUT /events/{id} with a new price returns 200, and a GET shows the new price
5. POST /events missing a required field returns 400 with error "Validation failed" and a details entry naming the field
6. GET, PUT or DELETE on an unknown id returns 404 with error "Event with id <id> not found"
7. DELETE /events/{id} returns 200, and a GET on it then returns 404

Cleanup: delete any event the test created.
