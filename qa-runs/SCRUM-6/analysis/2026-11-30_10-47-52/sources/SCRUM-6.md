# SCRUM-6: EH-01: Register, log in and log out

- Key: SCRUM-6
- Site: pratjadhav01temp01.atlassian.net
- Type: Story | Priority: High | Status: To Do
- Labels: UI, eventhub | Sprint: SCRUM Sprint 0
- Fetched: 2026-11-30 (read only)

## Description
Type: UI
Priority: High
Story: As a new user I want to create an account, log in and log out so that I get my own private EventHub sandbox.
Preconditions: a unique email for each run (for example qa+<timestamp>@test.com).

## Acceptance criteria
1. Opening the app while signed out redirects to /login
2. "Register" opens "Create your account"; a password without 8+ characters, an uppercase letter, a number and a symbol shows "Password does not meet the requirements below"
3. A different Confirm Password shows "Passwords do not match"
4. Valid details on "Create Account" create the account
5. Signing in with the new account lands on the home page showing "Discover & Book Amazing Events" and "Featured Events"
6. The nav shows Home, Events, My Bookings, API Docs, Admin and Logout; Admin opens a menu with Manage Events and Manage Bookings
7. Reloading the page keeps the user signed in
8. A wrong password shows an error and the user stays on /login; a badly formatted email shows "Enter a valid email"
9. Logout ends the session; opening /bookings afterwards redirects to /login

Cleanup: none (each account is its own sandbox).
