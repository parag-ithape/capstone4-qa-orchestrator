# Requirements: SCRUM-7

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-7 (EH-02 Create an event and find it)
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-7.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md`, web app (checked 2026-11-30)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-EVENTHUB-01 | Admin > Manage Events (/admin/events) shows the "+ New Event" form with Title, Description, Category, City, Venue, Event Date & Time, Price ($), Total Seats and Image URL (optional) | UI | High | SCRUM-7 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-02 AC1, p.7 UI reference; web app |
| REQ-EVENTHUB-02 | Submitting the empty form shows "Title is required", "Venue is required", "City is required" and "Event date is required" | UI | High | SCRUM-7 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-02 AC2; web app |
| REQ-EVENTHUB-03 | A past Event Date & Time shows "Must be a future date" | UI | High | SCRUM-7 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-02 AC2; web app |
| REQ-EVENTHUB-04 | A valid event (unique title, category Workshop, city Pune, future date, 20 seats) shows "Event created!" | UI | High | SCRUM-7 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.2–3 EH-02 AC3 |
| REQ-EVENTHUB-05 | The created event appears in the All Events table with seats 20/20 | UI | High | SCRUM-7 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC3 |
| REQ-EVENTHUB-06 | On Events (/events), typing part of the event title into "Search events, venues…" shows only that event; results update about 300 ms after typing stops | UI | High | SCRUM-7 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC4, p.2 Story index (300 ms search delay); web app |
| REQ-EVENTHUB-07 | With the search, Category Workshop plus City Pune still shows the event | UI | High | SCRUM-7 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC5 |
| REQ-EVENTHUB-08 | A filter combination that doesn't match shows "No events found" | UI | High | SCRUM-7 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC5; web app |
| REQ-EVENTHUB-09 | The filters are kept in the URL (search, category, city), so a reload shows the same results | UI | High | SCRUM-7 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC6; web app |
| REQ-EVENTHUB-10 | "Clear filters" brings back the full list | UI | High | SCRUM-7 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC7; web app |
| REQ-EVENTHUB-11 | Opening the event (/events/{id}) shows the same title, venue, city and date, "Price per ticket" and "20 / 20 seats" | UI | High | SCRUM-7 AC8; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 AC8, p.7 UI reference |
| REQ-EVENTHUB-12 | Cleanup: the created event is deleted through the API (DELETE /events/{id} returns 200) | API | Medium | SCRUM-7 Cleanup; EventHub Requirements – EH-01 to EH-10.pdf p.3 EH-02 Cleanup, p.8 API reference |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| - | none (SCRUM-7 and the PDF EH-02 section are word for word the same; the web app matched where checked) | - | - | - |

## Notes from the sources (not requirements)
- Precondition: logged in, with fewer than 6 custom events, or the oldest is replaced (SCRUM-7; PDF p.6 Sandbox rules). The web app shows the same note on the form. The test account has 1 custom event right now ("QA Seat Count Check 2311").
- Give every event a unique title, for example with a timestamp, so search never matches leftovers (PDF p.6 Sandbox rules).
- Success messages are toasts that close after 4.5 s. Assert on "Event created!" right after submitting (PDF p.7).
- Test IDs for this story (PDF p.7): `admin-event-form`, `event-title-input`, `add-event-btn`, `event-table-row`, `edit-event-btn`, `delete-event-btn`, `event-card`, `book-now-btn`.
- Suggested fault for the healing phase: Timing (300 ms search delay) (PDF p.2 Story index).
- Web app, seen on 2026-11-30 and not in any source:
  - The submit button is "+ Add Event" (`add-event-btn`).
  - The Description field's accessible name is its placeholder "Describe the event…", not "Description", so `getByLabel('Description')` may not find it.
  - The empty form also shows "Enter a valid price (≥ 0)" and "Must have at least 1 seat". No source lists these, so they are not requirements.
  - The Category options are Conference, Concert, Sports, Workshop and Festival. On /events they show with emojis (e.g. "🛠 Workshop", value `Workshop`). The City filter lists Mumbai, Bangalore, Delhi, Hyderabad, Chennai and Pune.
  - The admin table shows seats as "50/50". The details page shows "50 / 50 seats" and the label "PRICE PER TICKET" (upper case on screen).
  - Changing two filters right after each other can lose one of them from the URL if the test doesn't wait for the URL to update between changes.
- Known findings that touch this story (PDF p.9): the featured events are dated in the past while the form rejects past dates (#2, #5). "Hollywood Monsoon Night — Los Angeles" can't be found with the city filter (#4). The API returns price as a string (#1).
add count test case as well