# Test cases: SCRUM-13

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM-13-01 | TC-SCRUM-13-001 |
| REQ-SCRUM-13-02 | TC-SCRUM-13-002 |
| REQ-SCRUM-13-03 | TC-SCRUM-13-003 |
| REQ-SCRUM-13-04 | TC-SCRUM-13-004 |
| REQ-SCRUM-13-05 | TC-SCRUM-13-005 |
| REQ-SCRUM-13-06 | TC-SCRUM-13-006 |
| REQ-SCRUM-13-07 | TC-SCRUM-13-007 |
| REQ-SCRUM-13-08 | TC-SCRUM-13-008 |
| REQ-SCRUM-13-09 | TC-SCRUM-13-009 |
| REQ-SCRUM-13-10 | TC-SCRUM-13-010 |
| REQ-SCRUM-13-11 | TC-SCRUM-13-011 |
| REQ-SCRUM-13-12 | TC-SCRUM-13-012 |
| REQ-SCRUM-13-13 | TC-SCRUM-13-013 |
| REQ-SCRUM-13-14 | TC-SCRUM-13-014 |

Not covered: none

## Test Scenarios

### 1. Create and read
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM-13-001 Create an event returns 201 and availableSeats equals totalSeats
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-01 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with all required fields (title, category, venue, city, eventDate, price, totalSeats).

**Expected Results:**
- POST /events returns 201.
- availableSeats equals totalSeats.

#### 1.2 TC-SCRUM-13-002 Get an event by id returns 200 with all event fields and isStatic=false
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-02 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with all required fields.
2. Send GET /events/{id} with the returned id.

**Expected Results:**
- GET /events/{id} returns 200.
- The body has id, title, category, venue, city, eventDate, price, totalSeats and availableSeats.
- isStatic is false.

#### 1.3 TC-SCRUM-13-003 Price returned by GET matches the price sent
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-03 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with price 500.
2. Send GET /events/{id}.
3. Compare the price as a number (the API returns it as a string).

**Expected Results:**
- The price returned by GET /events/{id} matches the value sent (500).

### 2. List, search and filter
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM-13-004 Search by title returns the created event
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-04 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with the unique title.
2. Send GET /events?search=<title>.

**Expected Results:**
- The response includes the created event (matched by id and title).

#### 2.2 TC-SCRUM-13-005 Category filter returns only events of that category
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-05 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with category Conference.
2. Send GET /events?category=Conference.

**Expected Results:**
- Every returned event has category Conference.

#### 2.3 TC-SCRUM-13-006 City filter returns only events in that city
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-06 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with city Mumbai.
2. Send GET /events?city=Mumbai.

**Expected Results:**
- Every returned event has city Mumbai.

#### 2.4 TC-SCRUM-13-007 List response has pagination with total, page, limit and totalPages
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-07 | **Origin:** new

**Preconditions:** A valid token.

**Steps:**
1. Send GET /events.

**Expected Results:**
- The response has pagination with total, page, limit and totalPages.

### 3. Update
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM-13-008 Update the price with PUT and GET shows the new price
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-08 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with price 500.
2. Send PUT /events/{id} with the full event body (title, category, venue, city, eventDate, price, totalSeats) and the price changed to 750.
3. Send GET /events/{id}.

**Expected Results:**
- PUT /events/{id} returns 200.
- GET /events/{id} shows the new price (750).

### 4. Validation
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM-13-009 Create without a required field returns 400 Validation failed naming the field
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-09 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created (none expected).

**Steps:**
1. For each field in title, category, venue, city, eventDate, price, totalSeats: send POST /events with a full valid body but without that field.

**Expected Results:**
- Each POST /events returns 400.
- The error is "Validation failed".
- The details contain an entry naming the missing field.

### 5. Unknown id
**Seed:** `tests/seed.spec.ts`

#### 5.1 TC-SCRUM-13-010 GET on an unknown id returns 404
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-10 | **Origin:** new

**Preconditions:** A valid token.

**Steps:**
1. Send GET /events/99999999.

**Expected Results:**
- Returns 404.
- The error is "Event with id 99999999 not found".

#### 5.2 TC-SCRUM-13-011 PUT on an unknown id returns 404
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-11 | **Origin:** new

**Preconditions:** A valid token.

**Steps:**
1. Send PUT /events/99999999 with a full valid body (title, category, venue, city, eventDate, price, totalSeats).

**Expected Results:**
- Returns 404.
- The error is "Event with id 99999999 not found".

#### 5.3 TC-SCRUM-13-012 DELETE on an unknown id returns 404
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-12 | **Origin:** new

**Preconditions:** A valid token.

**Steps:**
1. Send DELETE /events/99999999.

**Expected Results:**
- Returns 404.
- The error is "Event with id 99999999 not found".

### 6. Delete
**Seed:** `tests/seed.spec.ts`

#### 6.1 TC-SCRUM-13-013 Delete an event returns 200 and GET then returns 404
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-13 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Send POST /events with all required fields.
2. Send DELETE /events/{id}.
3. Send GET /events/{id}.

**Expected Results:**
- DELETE /events/{id} returns 200.
- The following GET /events/{id} returns 404.

### 7. Response time
**Seed:** `tests/seed.spec.ts`

#### 7.1 TC-SCRUM-13-014 Every Events API call responds within 2 seconds
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-13-14 | **Origin:** new

**Preconditions:** A valid token; a unique event title (e.g. with a timestamp); cleanup: delete any event the test created.

**Steps:**
1. Time POST /events (all required fields).
2. Time GET /events/{id}.
3. Time GET /events.
4. Time PUT /events/{id} (full body, new price).
5. Time DELETE /events/{id}.

**Expected Results:**
- Each response arrives within 2 seconds.
