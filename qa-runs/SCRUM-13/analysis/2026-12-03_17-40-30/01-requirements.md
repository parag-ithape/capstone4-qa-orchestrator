# Requirements: SCRUM-13

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-13 – EH-08: Events API - full lifecycle
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-13.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (EH-08 p.5, API stories intro p.4, API reference and validation rules p.8, findings p.9–10)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM-13-01 | POST /events with all required fields returns 201, and availableSeats equals totalSeats | API | High | SCRUM-13 AC1; PDF p.5 EH-08 AC1; PDF p.8 API reference |
| REQ-SCRUM-13-02 | GET /events/{id} returns 200 with id, title, category, venue, city, eventDate, price, totalSeats, availableSeats and isStatic=false | API | High | SCRUM-13 AC2; PDF p.5 EH-08 AC2; PDF p.8 API reference |
| REQ-SCRUM-13-03 | The price returned by GET /events/{id} matches the value sent (the API returns it as a string) | API | High | SCRUM-13 AC2; PDF p.5 EH-08 AC2; PDF p.9 finding 1 |
| REQ-SCRUM-13-04 | GET /events?search=<title> returns the created event | API | High | SCRUM-13 AC3; PDF p.5 EH-08 AC3; PDF p.8 API reference (search param) |
| REQ-SCRUM-13-05 | GET /events with a category filter returns only events of that category | API | High | SCRUM-13 AC3; PDF p.5 EH-08 AC3; PDF p.8 API reference (category param) |
| REQ-SCRUM-13-06 | GET /events with a city filter returns only events in that city | API | High | SCRUM-13 AC3; PDF p.5 EH-08 AC3; PDF p.8 API reference (city param) |
| REQ-SCRUM-13-07 | The GET /events response has pagination with total, page, limit and totalPages | API | High | SCRUM-13 AC3; PDF p.5 EH-08 AC3 |
| REQ-SCRUM-13-08 | PUT /events/{id} with a new price returns 200, and a following GET /events/{id} shows the new price | API | High | SCRUM-13 AC4; PDF p.5 EH-08 AC4; PDF p.8 API reference |
| REQ-SCRUM-13-09 | POST /events missing a required field (title, category, venue, city, eventDate, price or totalSeats) returns 400 with error "Validation failed" and a details entry naming the missing field | API | High | SCRUM-13 AC5; PDF p.5 EH-08 AC5; PDF p.8 validation rules (required event fields) |
| REQ-SCRUM-13-10 | GET /events/{id} on an unknown id returns 404 with error "Event with id <id> not found" | API | High | SCRUM-13 AC6; PDF p.5 EH-08 AC6; PDF p.8 API reference |
| REQ-SCRUM-13-11 | PUT /events/{id} on an unknown id returns 404 with error "Event with id <id> not found" | API | High | SCRUM-13 AC6; PDF p.5 EH-08 AC6; PDF p.8 API reference (PUT 404) |
| REQ-SCRUM-13-12 | DELETE /events/{id} on an unknown id returns 404 with error "Event with id <id> not found" | API | High | SCRUM-13 AC6; PDF p.5 EH-08 AC6; PDF p.8 API reference (DELETE 404) |
| REQ-SCRUM-13-13 | DELETE /events/{id} returns 200, and a GET /events/{id} on it then returns 404 | API | High | SCRUM-13 AC7; PDF p.5 EH-08 AC7; PDF p.8 API reference |
| REQ-SCRUM-13-14 | Every Events API response in this story arrives within 2 seconds | API | High | PDF p.4 API stories intro ("each API test checks status, key fields and response time; the limit here is 2 s") |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-13 | no | yes | UI not described in Jira (Type: API), so no UI requirements. Creating/finding events in the UI is covered by EH-02 and EH-05. |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|

No conflicts: SCRUM-13 and PDF EH-08 have the same acceptance criteria word for word, and the PDF API reference (p.8) agrees with them.

## Notes from the sources (not requirements)
- Preconditions: a valid token. Cleanup: delete any event the test created (SCRUM-13, PDF p.5).
- API base URL is `https://api.eventhub.rahulshettyacademy.com/api`; every event call needs `Authorization: Bearer <token>` and returns 401 without it (PDF p.4). 401 checks belong to EH-07 / SCRUM-12. Paths are already in `config/endpoints.config.ts` (`events.list`, `events.create`, `events.byId`).
- REQ-14 (2 s limit) comes only from the PDF intro, not from the Jira ACs. The PDF lists "is 2 s the threshold the team wants?" as an open question (p.10). Delete the row if the 2 s limit should not apply to this story.
- Sandbox limit: 6 custom events per account; a 7th silently replaces the oldest, so missing cleanup shows up later as missing data (PDF p.7). Give every event a unique title, e.g. with a timestamp (PDF p.7).
- Featured events (isStatic: true) are shared and read-only (PDF p.7). Open question in the PDF (p.10): can PUT or DELETE change a featured event through the API? Not a requirement; don't test against featured events.
- Finding 1 (PDF p.9): Swagger says price is a number, but the API returns a string ("500"). Compare price as a number or as the string, not with a strict schema.
- The PDF overview (p.1) suggests "Renamed field" as the fault to inject for EH-08 in phase 3. This is for the fault-injection eval, not a requirement.
- Web app check (2026-12-03, test account, 2 throwaway events created and deleted):
  - POST returned 201 with availableSeats=20 = totalSeats, isStatic=false and price "500" (string). GET by id returned 200 with all the AC2 fields.
  - search=<title> returned only that event. category=Conference&city=Mumbai returned only matching events. pagination was `{total, page, limit, totalPages}`.
  - **PUT needs the full event body.** PUT with only `{price}` returned 400 "Validation failed" (title, category, venue, city, eventDate and totalSeats required). PUT with the full body and a new price returned 200, and GET showed the new price. Tests for REQ-08 and REQ-11 must send the full body.
  - Unknown id: GET and DELETE returned 404 "Event with id 99999999 not found". PUT returned 404 with a full body, but 400 (validation) with only `{price}`.
  - POST without title returned 400 "Validation failed" with details `[{field: "title", message: "Title is required"}]`.
  - DELETE returned 200 "Event deleted successfully"; a GET after it returned 404.
  - Response times were 57–636 ms.
