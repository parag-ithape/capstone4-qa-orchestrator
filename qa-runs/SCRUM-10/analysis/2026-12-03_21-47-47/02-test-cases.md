# Test cases: SCRUM-10

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM10-01 | TC-SCRUM10-001 |
| REQ-SCRUM10-02 | TC-SCRUM10-002 |
| REQ-SCRUM10-03 | TC-SCRUM10-003 |
| REQ-SCRUM10-04 | TC-SCRUM10-004 |
| REQ-SCRUM10-05 | TC-SCRUM10-005 |
| REQ-SCRUM10-06 | TC-SCRUM10-006 |
| REQ-SCRUM10-07 | TC-SCRUM10-007 |
| REQ-SCRUM10-08 | TC-SCRUM10-008 |
| REQ-SCRUM10-09 | TC-SCRUM10-009 |
| REQ-SCRUM10-10 | TC-SCRUM10-010 |
| REQ-SCRUM10-11 | TC-SCRUM10-011 |
| REQ-SCRUM10-12 | TC-SCRUM10-012 |
| REQ-SCRUM10-13 | TC-SCRUM10-013 |
| REQ-SCRUM10-14 | TC-SCRUM10-014 |

Not covered: none

## Test Scenarios

### 1. Edit event
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM10-001 Edit loads the custom event into the event form
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-01 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open Manage Events (/admin/events).
2. In the All Events table, find the row (`event-table-row`) with the unique title.
3. Click "Edit" (`edit-event-btn`) on that row.

**Expected Results:**
- The event form (`admin-event-form`) is loaded with the selected event; the title field (`event-title-input`) shows the unique title.

#### 1.2 TC-SCRUM10-002 Saving a changed price shows "Event updated!"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-02 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp), a known price and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Edit" on the unique-title row.
2. Change the price to a new value (keep the future date).
3. Save the form.
4. Read the toast right after saving (toasts close after 4.5 s).

**Expected Results:**
- "Event updated!" is shown.

#### 1.3 TC-SCRUM10-003 New price shows in the All Events table
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-03 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp), a known price and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Edit" on the unique-title row.
2. Change the price to a new value (keep the future date) and save.
3. Find the unique-title row in the All Events table.

**Expected Results:**
- The row shows the new price.

#### 1.4 TC-SCRUM10-004 New price shows on the event page (/events/{id})
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-04 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp), a known price and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Edit" on the unique-title row.
2. Change the price to a new value (keep the future date) and save.
3. Open the event page /events/{id}.

**Expected Results:**
- The event page shows the new price.

#### 1.5 TC-SCRUM10-005 "Cancel edit" leaves the event unchanged
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-05 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp), a known price and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Edit" on the unique-title row.
2. Change the price in the form without saving.
3. Click "Cancel edit".
4. Find the unique-title row in the All Events table.

**Expected Results:**
- The event is unchanged: the row still shows the original title and price.

### 2. Delete event
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM10-006 Delete asks for confirmation with "This action cannot be undone."
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-06 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events.
2. Click "Delete" (`delete-event-btn`) on the unique-title row.

**Expected Results:**
- A confirmation is shown with "This action cannot be undone."

#### 2.2 TC-SCRUM10-007 Confirming the delete shows "Event deleted"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-07 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Delete" on the unique-title row.
2. Confirm the delete.
3. Read the toast right after confirming (toasts close after 4.5 s).

**Expected Results:**
- "Event deleted" is shown.

#### 2.3 TC-SCRUM10-008 Deleted event is gone from the All Events table
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-08 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Delete" on the unique-title row.
2. Confirm the delete.
3. Look for the unique title in the All Events table.

**Expected Results:**
- The event is no longer in the All Events table.

#### 2.4 TC-SCRUM10-009 Deleted event is gone from Events (/events)
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-09 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open /admin/events and click "Delete" on the unique-title row.
2. Confirm the delete.
3. Open Events (/events) and search for the unique title.

**Expected Results:**
- The event is no longer listed on Events (/events).

#### 2.5 TC-SCRUM10-010 Deleted event's booking is gone from My Bookings
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-10 | **Origin:** new

**Preconditions:** Logged in; a custom event with a unique future-dated title (timestamp) and one booking, both created through the API. Cleanup: delete the remaining custom events through the API.

**Steps:**
1. Open My Bookings (/bookings) and note that the booking for the unique-title event is listed.
2. Open /admin/events, click "Delete" on the unique-title row and confirm.
3. Open My Bookings (/bookings) again.

**Expected Results:**
- The deleted event's booking is no longer listed in My Bookings.

### 3. Featured events
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM10-011 Featured events show "Read-only"
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-11 | **Origin:** new

**Preconditions:** Logged in. Featured events are shared; do not edit, delete or book them. Cleanup: none.

**Steps:**
1. Open /admin/events.
2. Find a featured event's row in the All Events table.

**Expected Results:**
- The featured event's row shows "Read-only".

#### 3.2 TC-SCRUM10-012 Featured events have no Edit or Delete buttons
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-12 | **Origin:** new

**Preconditions:** Logged in. Featured events are shared; do not edit, delete or book them. Cleanup: none.

**Steps:**
1. Open /admin/events.
2. Find a featured event's row in the All Events table.

**Expected Results:**
- The featured event's row has no Edit button and no Delete button.

### 4. Custom event limit
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM10-013 Adding a 7th custom event succeeds and the newest 6 remain
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-13 | **Origin:** new

**Preconditions:** Logged in; exactly 6 custom events with unique future-dated titles (timestamp, created in a known order) created through the API. Cleanup: delete all remaining custom events through the API.

**Steps:**
1. Open /admin/events.
2. Fill the event form with a 7th event (unique title, future date) and click add (`add-event-btn`).
3. Look at the custom events in the All Events table.

**Expected Results:**
- The 7th event is added.
- The newest 6 custom events remain: the 7th plus the 5 newest of the earlier ones.

#### 4.2 TC-SCRUM10-014 The oldest custom event is gone after adding a 7th
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM10-14 | **Origin:** new

**Preconditions:** Logged in; exactly 6 custom events with unique future-dated titles (timestamp, created in a known order) created through the API. Cleanup: delete all remaining custom events through the API.

**Steps:**
1. Open /admin/events.
2. Fill the event form with a 7th event (unique title, future date) and click add (`add-event-btn`).
3. Look for the oldest custom event's title in the All Events table.

**Expected Results:**
- The oldest custom event is gone.
