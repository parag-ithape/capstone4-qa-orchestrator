# Test cases: SCRUM-7

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-EVENTHUB-01 | TC-EVENTHUB-001 |
| REQ-EVENTHUB-02 | TC-EVENTHUB-002 |
| REQ-EVENTHUB-03 | TC-EVENTHUB-003 |
| REQ-EVENTHUB-04 | TC-EVENTHUB-004 |
| REQ-EVENTHUB-05 | TC-EVENTHUB-004 |
| REQ-EVENTHUB-06 | TC-EVENTHUB-005 |
| REQ-EVENTHUB-07 | TC-EVENTHUB-006 |
| REQ-EVENTHUB-08 | TC-EVENTHUB-007 |
| REQ-EVENTHUB-09 | TC-EVENTHUB-008 |
| REQ-EVENTHUB-10 | TC-EVENTHUB-009 |
| REQ-EVENTHUB-11 | TC-EVENTHUB-010 |
| REQ-EVENTHUB-12 | TC-EVENTHUB-011 |

Not covered: none

## Test Scenarios

### 1. Create event form (Admin > Manage Events)
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-EVENTHUB-001 New Event form shows all fields
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-01 | **Origin:** new

**Preconditions:** Logged in with the test account; fewer than 6 custom events.

**Steps:**
1. Open Admin > Manage Events (/admin/events).
2. Look at the "+ New Event" form.

**Expected Results:**
- The "+ New Event" form shows Title, Description, Category, City, Venue, Event Date & Time, Price ($), Total Seats and Image URL (optional).

#### 1.2 TC-EVENTHUB-002 Empty form shows the required-field messages
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-02 | **Origin:** new

**Preconditions:** Logged in with the test account; fewer than 6 custom events.

**Steps:**
1. Open /admin/events.
2. Leave all fields empty and click "+ Add Event".

**Expected Results:**
- "Title is required" is shown.
- "Venue is required" is shown.
- "City is required" is shown.
- "Event date is required" is shown.

#### 1.3 TC-EVENTHUB-003 Past date shows "Must be a future date"
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-03 | **Origin:** new

**Preconditions:** Logged in with the test account; fewer than 6 custom events.

**Steps:**
1. Open /admin/events.
2. Fill Title (unique, with a timestamp), Category Workshop, City Pune, Venue and Total Seats 20.
3. Enter a past date in Event Date & Time.
4. Click "+ Add Event".

**Expected Results:**
- "Must be a future date" is shown.

#### 1.4 TC-EVENTHUB-004 Valid event is created and listed with seats 20/20
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-04, REQ-EVENTHUB-05 | **Origin:** new

**Preconditions:** Logged in with the test account; fewer than 6 custom events. Cleanup: delete the event with DELETE /events/{id} (TC-EVENTHUB-011).

**Steps:**
1. Open /admin/events.
2. Fill Title (unique, with a timestamp), Category Workshop, City Pune, Venue, a future Event Date & Time, Price and Total Seats 20.
3. Click "+ Add Event" and check the message right away (toasts close after 4.5 s).
4. Find the new event in the All Events table.

**Expected Results:**
- "Event created!" is shown.
- The event appears in the All Events table with seats 20/20.

### 2. Search and filters on Events (/events)
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-EVENTHUB-005 Search by part of the title shows only that event
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-06 | **Origin:** new

**Preconditions:** Logged in with the test account; fewer than 6 custom events. The test has created an event (unique title with a timestamp, Workshop, Pune, future date, 20 seats) through the UI or POST /events.

**Steps:**
1. Open /events.
2. Type part of the event's unique title into "Search events, venues…".
3. Wait for the results to update (about 300 ms after typing stops).

**Expected Results:**
- Only the created event is shown.

#### 2.2 TC-EVENTHUB-006 Search plus Category Workshop and City Pune still shows the event
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-07 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Open /events and type part of the unique title into "Search events, venues…".
2. Select Category Workshop and wait for the URL to update.
3. Select City Pune and wait for the URL to update (changing both right after each other can drop one from the URL).

**Expected Results:**
- The created event is still shown.

#### 2.3 TC-EVENTHUB-007 Non-matching filters show "No events found"
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-08 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Open /events and type part of the unique title into "Search events, venues…".
2. Select a city that doesn't match the event (for example Mumbai) and wait for the URL to update.

**Expected Results:**
- "No events found" is shown.

#### 2.4 TC-EVENTHUB-008 Filters are kept in the URL and survive a reload
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-09 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Open /events and type part of the unique title into "Search events, venues…".
2. Select Category Workshop and wait for the URL to update, then select City Pune and wait for the URL to update.
3. Check the URL.
4. Reload the page.

**Expected Results:**
- The URL contains search, category and city.
- After the reload the same results are shown (the created event).

#### 2.5 TC-EVENTHUB-009 "Clear filters" brings back the full list
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-10 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Open /events and note the full list.
2. Type part of the unique title into "Search events, venues…" so only the created event is shown.
3. Click "Clear filters".

**Expected Results:**
- The full list is shown again.

### 3. Event details and cleanup
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-EVENTHUB-010 Event details match the created event
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-11 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Open /events and search for the created event.
2. Open the event (/events/{id}).

**Expected Results:**
- The same title, venue, city and date are shown.
- "Price per ticket" is shown.
- "20 / 20 seats" is shown.

#### 3.2 TC-EVENTHUB-011 Cleanup deletes the created event through the API
**Type:** API | **Priority:** Medium | **Covers:** REQ-EVENTHUB-12 | **Origin:** new

**Preconditions:** Same as TC-EVENTHUB-005.

**Steps:**
1. Send DELETE /events/{id} for the created event with the test account's token.

**Expected Results:**
- DELETE /events/{id} returns 200.
