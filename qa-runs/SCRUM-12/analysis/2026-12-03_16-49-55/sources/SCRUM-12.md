# SCRUM-12: EH-07: Auth API - register, log in and protect routes

- Key: SCRUM-12
- Status: To Do
- Type: Story, Priority: High
- Labels: API, eventhub

## Description
Type: API
Priority: High
Story: As an API client I want to register, log in and use my token so that only I can reach my sandbox data.
Preconditions: a unique email for each run.

## Acceptance criteria
1. POST /auth/register returns 201 with success=true and a token
2. Registering the same email again returns 400
3. POST /auth/login returns 200 with success=true, token, user.id and user.email
4. A wrong password returns 400; an email with no account returns 404; a badly formatted email or a password under 6 characters returns 400
5. GET /auth/me with the token returns 200 and the same email
6. GET /auth/me, GET /events and GET /bookings with no token or a bad token return 401
7. Every response arrives within 2 seconds

Cleanup: none.
