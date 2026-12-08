# Requirements: SCRUM-10

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-10 (EH-05 Edit, delete and replace custom events)
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-10.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md` (web app not checked, see Notes)

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-SCRUM10-01 | On Manage Events (/admin/events), "Edit" on a custom event loads that event into the event form | UI | Medium | SCRUM-10 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC1, p.7 UI reference (/admin/events) |
| REQ-SCRUM10-02 | Changing the price in the edit form and saving shows "Event updated!" | UI | Medium | SCRUM-10 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC1 |
| REQ-SCRUM10-03 | After saving, the new price shows in the All Events table | UI | Medium | SCRUM-10 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC1 |
| REQ-SCRUM10-04 | After saving, the new price shows on the event page (/events/{id}) | UI | Medium | SCRUM-10 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC1 |
| REQ-SCRUM10-05 | "Cancel edit" leaves the event unchanged | UI | Medium | SCRUM-10 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC2 |
| REQ-SCRUM10-06 | "Delete" on a custom event asks for confirmation with "This action cannot be undone." | UI | Medium | SCRUM-10 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC3 |
| REQ-SCRUM10-07 | Confirming the delete shows "Event deleted" | UI | Medium | SCRUM-10 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC3 |
| REQ-SCRUM10-08 | After deleting, the event is no longer in the All Events table | UI | Medium | SCRUM-10 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC3 |
| REQ-SCRUM10-09 | After deleting, the event is no longer listed on Events (/events) | UI | Medium | SCRUM-10 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC3 |
| REQ-SCRUM10-10 | After deleting, the deleted event's booking is no longer listed in My Bookings | UI | Medium | SCRUM-10 AC4; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC4, p.6 Sandbox rules ("Deleting an event also deletes its bookings"), p.8 API reference (DELETE /events/{id} also deletes its bookings) |
| REQ-SCRUM10-11 | Featured events show "Read-only" in the All Events table | UI | Medium | SCRUM-10 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC5, p.6 Sandbox rules (featured events are read-only) |
| REQ-SCRUM10-12 | Featured events have no Edit or Delete buttons in the All Events table | UI | Medium | SCRUM-10 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC5 |
| REQ-SCRUM10-13 | With 6 custom events, adding a 7th succeeds and the newest 6 custom events remain | UI | Medium | SCRUM-10 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC6, p.6 Sandbox rules (limit 6 custom events, oldest replaced) |
| REQ-SCRUM10-14 | With 6 custom events, after adding a 7th the oldest custom event is gone | UI | Medium | SCRUM-10 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.4 EH-05 AC6, p.6 Sandbox rules |

## UI / API check
| Jira key | UI in source? | API in source? | Note |
|---|---|---|---|
| SCRUM-10 | yes | no | API is used only for setup (custom event + 1 booking) and cleanup, with no endpoint, status code or response field to check, so no API requirements. Event delete through the API belongs to EH-08/EH-10. |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| – | None. SCRUM-10 and PDF EH-05 (p.4) say the same thing word for word; the PDF's sandbox rules (p.6) and API reference (p.8) agree with them. | | | |

## Notes from the sources (not requirements)
- Preconditions: logged in; a custom event with one booking, both created through the API (SCRUM-10; PDF p.4).
- Cleanup: delete the remaining custom events through the API (SCRUM-10; PDF p.4). Deleting an event also deletes its bookings (PDF p.6).
- Limits: 6 custom events per account; adding one more silently replaces the oldest. A missing cleanup shows up later as vanished data, so the 7th-event test should start from a known set of custom events (PDF p.6).
- Give every created event a unique title (e.g. with a timestamp) so table and search checks never match leftovers (PDF p.6).
- Featured events (isStatic: true) are shared and read-only; don't edit, delete or book them (PDF p.6).
- Success messages are toasts that close after 4.5 s, so assert "Event updated!" and "Event deleted" right after the action (PDF p.7).
- Test IDs from the UI reference for /admin/events: `admin-event-form`, `event-title-input`, `add-event-btn`, `event-table-row`, `edit-event-btn`, `delete-event-btn` (PDF p.7). The confirm button test ID `confirm-dialog-yes` is listed for /bookings and /admin/bookings, not for /admin/events.
- PDF p.1 story index: suggested fault for EH-05 in phase 3 is "Changed locator".
- The API delete returns "Event deleted successfully" (PDF p.9); the UI toast text in EH-05 is "Event deleted". These are different channels, not a conflict, but the live toast text hasn't been checked.
- Finding 5: the event form rejects past dates (PDF p.9). Any event created or edited in the form needs a future date.
- Finding 1: price comes back from the API as a string ("500"); compare prices as numbers if the API is used to check the new price (PDF p.9).
- Open question in the PDF (p.10) about changing featured events through PUT/DELETE belongs to EH-08, not here.
- Web app: not checked on 2026-12-03. The saved login (`.auth/user-0.json`) couldn't be loaded into the MCP browser (no storage-state tool, and the code runner can't read files), so /admin/events redirected to /login. Texts such as "Cancel edit", "Read-only" and the toasts haven't been checked against the live app.
