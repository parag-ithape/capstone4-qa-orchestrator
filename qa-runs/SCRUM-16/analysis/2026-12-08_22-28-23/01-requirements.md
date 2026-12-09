# Requirements: SCRUM-16

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-16 – Browse and search upcoming events
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-16.md`; `qa-runs/_sources/eventhub/EventHub Requirements - EH-01 to EH-18.pdf.md` (parts about the Events page and the events API: EH-02, EH-08 AC3, EH-11 AC1, UI reference, API reference); web app (8 Dec 2026)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM-16-01 | The Events page lists upcoming events; each event shows its title, city, date and price. | UI | High | SCRUM-16 AC1 |
| REQ-SCRUM-16-02 | The Events page (/events) is titled "Upcoming Events" and shows at most 12 event cards per page. | UI | Medium | PDF p.10 UI reference (/events); PDF p.5 EH-11 AC1 |
| REQ-SCRUM-16-03 | Typing a keyword in the search box "Search events, venues…" shows only events whose title or venue matches the keyword. | UI | High | SCRUM-16 AC2; PDF p.3 EH-02 AC4; PDF p.10 UI reference |
| REQ-SCRUM-16-04 | Search results update about 300 ms after typing stops. | UI | Low | PDF p.3 EH-02 AC4 |
| REQ-SCRUM-16-05 | Searching for a keyword with no matches shows an empty state ("No events found") instead of an error. | UI | High | SCRUM-16 AC3; PDF p.3 EH-02 AC5 ("No events found"); web app |
| REQ-SCRUM-16-06 | The search is kept in the URL (`search=`), so a reload shows the same results. | UI | Medium | PDF p.3 EH-02 AC6 |
| REQ-SCRUM-16-07 | "Clear filters" brings back the full list. | UI | Medium | PDF p.3 EH-02 AC7 |
| REQ-SCRUM-16-08 | GET /events?city=<city> returns 200 and every returned event has that city. | API | High | SCRUM-16 AC4; PDF p.7 EH-08 AC3; PDF p.11 API reference |
| REQ-SCRUM-16-09 | GET /events?category=<category> returns 200 and every returned event has that category. | API | High | SCRUM-16 AC4; PDF p.7 EH-08 AC3; PDF p.11 API reference |
| REQ-SCRUM-16-10 | GET /events returns results in pages: with `limit=N` the number of returned events never exceeds N. | API | High | SCRUM-16 AC5; PDF p.11 API reference (page, limit) |
| REQ-SCRUM-16-11 | The GET /events response has pagination with total, page, limit and totalPages. | API | Medium | PDF p.7 EH-08 AC3 |
| REQ-SCRUM-16-12 | GET /events?search=<title> returns the matching event. | API | Medium | PDF p.7 EH-08 AC3 |
| REQ-SCRUM-16-13 | GET /events without a token or with a bad token returns 401. | API | Medium | PDF p.6 API stories intro; PDF p.6 EH-07 AC6; PDF p.11 API reference |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-16 | yes | no | Jira describes API behaviour (city/category filter, page size) but names no endpoint, method, status code or field. The endpoint, parameters, status codes and pagination fields in REQ-08 to REQ-13 come from the PDF (EH-08 AC3, API reference p.11). |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|

No conflicts found between SCRUM-16 and the PDF.

## Notes from the sources (not requirements)
- SCRUM-16 is not one of the EH stories in the PDF. The matching parts are EH-02 (search and filters on /events), EH-08 AC3 (events API filters and pagination), EH-11 AC1 (12 per page) and the UI/API reference tables.
- Web app, signed out: opening /events redirected to /login (matches PDF EH-12 AC1).
- Web app, signed in: /events showed 8 cards: 3 featured and 5 leftover custom events "QA EH06 …" (Pune, Wed, 8 Dec). Cards also show category, venue, seats left and "Book Now". The test IDs `event-card` and `book-now-btn` are present.
- Web app: cards show the date without a year ("Tue, 20 Oct"). The 3 featured events are dated 18 Apr, 12 Jul and 20 Oct 2026, before today (8 Dec 2026), but they are still listed under "Upcoming Events" (PDF finding 2). This affects "upcoming" in REQ-01.
- Web app: the city filter offers Mumbai, Bangalore, Delhi, Hyderabad, Chennai and Pune. It has no Los Angeles, so "Hollywood Monsoon Night — Los Angeles" can't be found through it (PDF finding 4).
- Web app: a search with no matches set `?search=…` in the URL and showed "No events found" and "Try adjusting your filters or search terms to find what you're looking for." There was no error.
- Web app (API): GET /events returned `success`, `data` and `pagination`. With no `limit`, the default was 10 (the UI shows 12 per page, PDF p.10). `limit=2&page=1` returned 2 events with total 8 and totalPages 4.
- Web app (API): `search=Mumbai` returned "Hollywood Monsoon Night — Los Angeles". Neither its title nor its venue ("Dome, NSCI SVP Stadium, Worli") contains "Mumbai", so the search seems to match other fields too (for example the description). This is wider than "title or venue" in SCRUM-16 AC2. Tests for REQ-03 should use a keyword that appears only in a title or a venue.
- Price is returned as a string (PDF finding 1). Compare prices as numbers.
- Test data: use a unique title for every created event, stay within the limit of 6 custom events, and delete created events afterwards (PDF p.10).
- `qa-runs/_sources/eventhub/` still holds the text of the old PDF (EH-01 to EH-10), which has been deleted from `inputs/`. It was not used here.
