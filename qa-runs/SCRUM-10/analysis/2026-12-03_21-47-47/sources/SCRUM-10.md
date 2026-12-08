# SCRUM-10: EH-05: Edit, delete and replace custom events

- Key: SCRUM-10
- Type: Story
- Status: To Do
- Priority: Medium
- Labels: UI, eventhub
- Fetched: 2026-12-03 (atlassian MCP, read only)

## Description
Type: UI
Priority: Medium
Story: As a logged-in user I want to edit and delete my events so that my test data stays accurate.
Preconditions: a custom event with one booking, both created through the API.

## Acceptance criteria
1. "Edit" loads the event into the form; changing the price and saving shows "Event updated!", and the new price shows in the table and on the event page
2. "Cancel edit" leaves the event unchanged
3. "Delete" asks for confirmation ("This action cannot be undone."); confirming shows "Event deleted" and removes it from the table and from Events
4. The deleted event's booking is gone from My Bookings too
5. Featured events show "Read-only" in the table and have no Edit or Delete buttons
6. With 6 custom events, adding a 7th replaces the oldest one: the newest 6 remain and the oldest is gone

Cleanup: delete the remaining custom events through the API.
