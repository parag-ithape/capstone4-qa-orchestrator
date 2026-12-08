# Test cases: SCRUM-11

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM11-01 | TC-SCRUM11-001 |
| REQ-SCRUM11-02 | TC-SCRUM11-002 |
| REQ-SCRUM11-03 | TC-SCRUM11-003 |
| REQ-SCRUM11-04 | TC-SCRUM11-004 |
| REQ-SCRUM11-05 | TC-SCRUM11-005 |
| REQ-SCRUM11-06 | TC-SCRUM11-006 |
| REQ-SCRUM11-07 | TC-SCRUM11-007 |
| REQ-SCRUM11-08 | TC-SCRUM11-008 |
| REQ-SCRUM11-09 | TC-SCRUM11-009 |
| REQ-SCRUM11-10 | TC-SCRUM11-010 |
| REQ-SCRUM11-11 | TC-SCRUM11-011 |
| REQ-SCRUM11-12 | TC-SCRUM11-012 |
| REQ-SCRUM11-13 | TC-SCRUM11-013 |

Not covered: none

## Test Scenarios

### 1. Manage Bookings list
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM11-001 Manage Bookings shows "3 total bookings"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-01 | **Origin:** new

**Preconditions:** Logged in; all bookings cleared, then a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open Admin > Manage Bookings (/admin/bookings).

**Expected Results:**
- Manage Bookings shows "3 total bookings".

#### 1.2 TC-SCRUM11-002 Each Manage Bookings row shows reference, event, customer, tickets, total, status and booking date
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-02 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Look at each booking row in the list.

**Expected Results:**
- Each row shows the booking's reference, event, customer, tickets, total, status and booking date.

### 2. Status filter
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM11-003 Status filter offers All Statuses, Confirmed and Cancelled
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-03 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Open the status select and read its options.

**Expected Results:**
- The status filter offers All Statuses, Confirmed and Cancelled.

#### 2.2 TC-SCRUM11-004 Choosing Confirmed shows only bookings with that status
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-04 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Choose "Confirmed" in the status select.

**Expected Results:**
- Only bookings with that status are shown: every visible row has status Confirmed.

#### 2.3 TC-SCRUM11-005 A filter with no matching bookings shows "No bookings found"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-05 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings (all Confirmed) made through the API, no cancelled bookings. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Choose "Cancelled" in the status select (no booking matches).

**Expected Results:**
- "No bookings found" is shown.

### 3. View and cancel
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM11-006 View opens the booking's details page
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-06 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings and note the reference of the first booking row.
2. Click "View" on that row.

**Expected Results:**
- That booking's details page opens (it shows the same booking reference).

#### 3.2 TC-SCRUM11-007 Cancel asks for confirmation
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-07 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Click "Cancel" on a booking row.

**Expected Results:**
- The page asks for confirmation (confirm dialog with the Yes button `confirm-dialog-yes`).

#### 3.3 TC-SCRUM11-008 Confirming the cancel shows "Booking cancelled"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-08 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings.
2. Click "Cancel" on a booking row.
3. Click the confirm dialog Yes button (`confirm-dialog-yes`).
4. Read the toast right after confirming (toasts close after 4.5 s).

**Expected Results:**
- "Booking cancelled" is shown.

#### 3.4 TC-SCRUM11-009 After the cancel the total drops from 3 to 2 bookings
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-09 | **Origin:** new

**Preconditions:** Logged in; all bookings cleared, then a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open /admin/bookings and check it shows "3 total bookings".
2. Click "Cancel" on a booking row.
3. Confirm with the Yes button (`confirm-dialog-yes`).

**Expected Results:**
- The total drops from 3 to 2 bookings ("2 total bookings").

### 4. Clear all bookings
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM11-010 Clear all bookings opens the browser dialog
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-10 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Open My Bookings (/bookings).
2. Register a dialog handler (the confirmation is a native browser dialog, not `confirm-dialog-yes`); dismiss it so no data is cleared.
3. Click "Clear all bookings".

**Expected Results:**
- The browser dialog "Clear all your bookings? This cannot be undone." opens.

#### 4.2 TC-SCRUM11-011 Accepting the clear-all dialog leaves My Bookings showing "No bookings yet"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-11 | **Origin:** new

**Preconditions:** Logged in; a custom event (unique future-dated title with timestamp) with three bookings made through the API. Cleanup: delete the event through the API (bookings are cleared by the test).

**Steps:**
1. Open My Bookings (/bookings).
2. Register a dialog handler that accepts the native browser dialog.
3. Click "Clear all bookings".

**Expected Results:**
- My Bookings shows "No bookings yet".

### 5. Booking limit
**Seed:** `tests/seed.spec.ts`

#### 5.1 TC-SCRUM11-012 A 10th booking succeeds and the booking count stays at 9
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-12 | **Origin:** new

**Preconditions:** Logged in; all bookings cleared first, then exactly 9 bookings made through the API on a custom event (unique future-dated title with timestamp) with enough seats (quantity 1–10 per booking). Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Make a 10th booking on the same custom event (through the booking form).
2. Open My Bookings (/bookings) and count the booking cards (`booking-card`).

**Expected Results:**
- The 10th booking succeeds.
- The booking count stays at 9.

#### 5.2 TC-SCRUM11-013 After a 10th booking the oldest booking is gone
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM11-13 | **Origin:** new

**Preconditions:** Logged in; all bookings cleared first, then exactly 9 bookings made through the API on a custom event (unique future-dated title with timestamp) with enough seats (quantity 1–10 per booking); the reference of the first (oldest) booking is noted. Cleanup: clear all bookings (DELETE /bookings) and delete the event through the API.

**Steps:**
1. Make a 10th booking on the same custom event.
2. Open My Bookings (/bookings) and read the booking references (`booking-id`).

**Expected Results:**
- The oldest booking is gone: its reference is no longer listed.
