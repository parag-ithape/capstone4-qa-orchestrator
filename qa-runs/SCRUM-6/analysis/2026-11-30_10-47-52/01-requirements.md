# Requirements: SCRUM-6

Status: APPROVED
<!-- Reviewer: edit or delete rows as needed, answer each conflict by naming the correct source, then change DRAFT to APPROVED. -->

Scope: SCRUM-6 (EH-01 Register, log in and log out)
Inputs: `inputs/eventhub/`
Sources: `sources/SCRUM-6.md`, `qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md`

## Requirements
| REQ-ID | Requirement | Type | Priority | Source |
|---|---|---|---|---|
| REQ-EVENTHUB-01 | Opening the app while signed out redirects to /login | UI | High | SCRUM-6 AC1; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC1 |
| REQ-EVENTHUB-02 | "Register" on the login page opens "Create your account" (/register) | UI | High | SCRUM-6 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC2, p.7 UI reference |
| REQ-EVENTHUB-03 | A password without 8+ characters, an uppercase letter, a number and a symbol shows "Password does not meet the requirements below" | UI | High | SCRUM-6 AC2; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC2, p.6 Sandbox rules (Passwords) |
| REQ-EVENTHUB-04 | A Confirm Password different from Password shows "Passwords do not match" | UI | High | SCRUM-6 AC3; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC3 |
| REQ-EVENTHUB-05 | Valid details (unique email, e.g. qa+<timestamp>@test.com) submitted with "Create Account" create the account | UI | High | SCRUM-6 AC4 + Preconditions; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC4 |
| REQ-EVENTHUB-06 | Signing in with the new account lands on the home page (/) showing "Discover & Book Amazing Events" and "Featured Events" | UI | High | SCRUM-6 AC5; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC5, p.7 UI reference |
| REQ-EVENTHUB-07 | When signed in, the nav shows Home, Events, My Bookings, API Docs, Admin and Logout | UI | High | SCRUM-6 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC6, p.7 UI reference |
| REQ-EVENTHUB-08 | Admin opens a menu with Manage Events and Manage Bookings | UI | High | SCRUM-6 AC6; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC6, p.7 UI reference |
| REQ-EVENTHUB-09 | Reloading the page keeps the user signed in | UI | High | SCRUM-6 AC7; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC7 |
| REQ-EVENTHUB-10 | Signing in with a wrong password shows an error and the user stays on /login | UI | High | SCRUM-6 AC8; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC8 |
| REQ-EVENTHUB-11 | A badly formatted email on login shows "Enter a valid email" | UI | High | SCRUM-6 AC8; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC8 |
| REQ-EVENTHUB-12 | Logout ends the session; opening /bookings afterwards redirects to /login | UI | High | SCRUM-6 AC9; EventHub Requirements – EH-01 to EH-10.pdf p.2 EH-01 AC9 |

## Conflicts
| # | Statement | Source A says | Source B says | Correct source (reviewer fills in) |
|---|---|---|---|---|
| - | none | - | - | - |

## Notes from the sources (not requirements)
- UI reference (p.7): /login has labels Email, Password, button Sign In, link Register; /register has test IDs register-email, register-password, register-btn and field Confirm Password.
- Sandbox rules (p.6): don't use the public sample credentials shown on the login page; credentials go in `.env` only. Login token is stored in localStorage under `eventhub_token`.
- Open item in the doc (p.10): "confirm Logout lands on /login" — no source states where Logout lands, so it is not a requirement (REQ-EVENTHUB-12 covers only the /bookings redirect).
- Cleanup: none (each account is its own sandbox).
- The web app was not checked in this run.
