# Requirements: SCRUM-12

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-12 – EH-07: Auth API - register, log in and protect routes
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-12.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (EH-07 p.4, API notes p.4–5, API reference p.7–8)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM-12-01 | POST /auth/register with a new unique email returns 201 with success=true and a token | API | High | SCRUM-12 AC1; PDF p.4 EH-07 AC1; PDF p.7 API reference |
| REQ-SCRUM-12-02 | POST /auth/register with an email that is already registered returns 400 | API | High | SCRUM-12 AC2; PDF p.4 EH-07 AC2; PDF p.7–8 API reference ("email taken") |
| REQ-SCRUM-12-03 | POST /auth/login with valid credentials returns 200 with success=true, token, user.id and user.email | API | High | SCRUM-12 AC3; PDF p.4 EH-07 AC3; PDF p.8 API reference |
| REQ-SCRUM-12-04 | POST /auth/login with a wrong password returns 400 | API | High | SCRUM-12 AC4; PDF p.4 EH-07 AC4; PDF p.8 API reference |
| REQ-SCRUM-12-05 | POST /auth/login with an email that has no account returns 404 | API | High | SCRUM-12 AC4; PDF p.4 EH-07 AC4; PDF p.8 API reference |
| REQ-SCRUM-12-06 | A badly formatted email returns 400 | API | High | SCRUM-12 AC4; PDF p.4 EH-07 AC4; PDF p.7 API reference (register: "bad email") |
| REQ-SCRUM-12-07 | A password under 6 characters returns 400 | API | High | SCRUM-12 AC4; PDF p.4 EH-07 AC4; PDF p.5 ("The API accepts a minimum of 6"); PDF p.7 API reference (register: "short password") |
| REQ-SCRUM-12-08 | GET /auth/me with a valid token returns 200 and the same email that was registered / logged in | API | High | SCRUM-12 AC5; PDF p.4 EH-07 AC5; PDF p.8 API reference |
| REQ-SCRUM-12-09 | GET /auth/me with no token or a bad token returns 401 | API | High | SCRUM-12 AC6; PDF p.4 EH-07 AC6; PDF p.8 API reference; web app |
| REQ-SCRUM-12-10 | GET /events with no token or a bad token returns 401 | API | High | SCRUM-12 AC6; PDF p.4 EH-07 AC6 and API stories intro; PDF p.8 API reference; web app |
| REQ-SCRUM-12-11 | GET /bookings with no token or a bad token returns 401 | API | High | SCRUM-12 AC6; PDF p.4 EH-07 AC6 and API stories intro; PDF p.8 API reference; web app |
| REQ-SCRUM-12-12 | Every Auth API response in this story arrives within 2 seconds | API | High | SCRUM-12 AC7; PDF p.4 EH-07 AC7 and API stories intro ("the limit here is 2 s") |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-12 | no | yes | UI not described in Jira (Type: API), so no UI requirements. Register/login UI is covered by EH-01. |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|

No conflicts: SCRUM-12 and PDF EH-07 have the same acceptance criteria word for word, and the PDF API reference (p.7–8) agrees with them.

## Notes from the sources (not requirements)
- Preconditions: a unique email for each run. Cleanup: none (SCRUM-12, PDF p.4).
- API base URL is `https://api.eventhub.rahulshettyacademy.com/api`; protected calls use `Authorization: Bearer <token>` (PDF p.4). Paths are already in `config/endpoints.config.ts` (`auth.register`, `auth.login`, `auth.me`).
- The token is a JWT valid for 7 days (PDF p.5, p.7).
- Swagger marks only /auth/me as protected, but /events and /bookings also return 401 without a token (PDF p.4 and findings #3). This is a known doc gap, not a conflict: Jira and the PDF both require 401.
- Password rules differ by layer: the register form needs 8+ characters with an uppercase letter, a number and a symbol, but the API accepts a minimum of 6 (PDF p.5). This story tests only the API rule.
- AC4 doesn't say which endpoint should reject a badly formatted email or a short password. The API reference lists these errors under POST /auth/register (PDF p.7), so REQ-06/07 don't name an endpoint. Phase 2 can test register, which the reference covers.
- The PDF overview (p.1) suggests "Changed status code" as the fault to inject for EH-07 in phase 3. This is for the fault-injection eval, not a requirement.
- Don't use the public sample credentials; keep test-account credentials in `.env` only (PDF p.5).
- Web app check (2026-12-03, no token): GET /events, GET /bookings and GET /auth/me returned 401; GET /events with `Bearer bad` returned 401. The response times were 0.5–1.6 s.
