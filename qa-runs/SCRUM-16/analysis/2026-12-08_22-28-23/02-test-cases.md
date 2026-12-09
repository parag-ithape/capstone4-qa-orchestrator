# Test cases: SCRUM-16

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM-16-01 | TC-SCRUM-16-001 |
| REQ-SCRUM-16-02 | TC-SCRUM-16-002 |
| REQ-SCRUM-16-03 | TC-SCRUM-16-003, TC-SCRUM-16-004 |
| REQ-SCRUM-16-04 | TC-SCRUM-16-005 |
| REQ-SCRUM-16-05 | TC-SCRUM-16-006 |
| REQ-SCRUM-16-06 | TC-SCRUM-16-007 |
| REQ-SCRUM-16-07 | TC-SCRUM-16-008 |
| REQ-SCRUM-16-08 | TC-SCRUM-16-009 |
| REQ-SCRUM-16-09 | TC-SCRUM-16-010 |
| REQ-SCRUM-16-10 | TC-SCRUM-16-011 |
| REQ-SCRUM-16-11 | TC-SCRUM-16-012 |
| REQ-SCRUM-16-12 | TC-SCRUM-16-013 |
| REQ-SCRUM-16-13 | TC-SCRUM-16-014, TC-SCRUM-16-015 |

Not covered: none

Test data (from the requirements notes): where a test needs its own event, create it with a unique made-up title, stay within the limit of 6 custom events, and delete it afterwards. Compare prices as numbers (the API returns them as strings). Search keywords must appear only in a title or a venue.

## Test Scenarios

### 1. Events page – listing
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM-16-001 Events list shows title, city, date and price for each event
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM-16-01 | **Origin:** new

**Preconditions:** Signed in as the test user

**Steps:**
1. Open /events.
2. Look at every event card.

**Expected Results:**
- The page lists upcoming events.
- Each event card shows its title, city, date and price.

#### 1.2 TC-SCRUM-16-002 Events page title and page size
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM-16-02 | **Origin:** new

**Preconditions:** Signed in as the test user

**Steps:**
1. Open /events.
2. Count the event cards on the first page.

**Expected Results:**
- The page is titled "Upcoming Events".
- No more than 12 event cards are shown on the page.

### 2. Events page – search
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM-16-003 Search by a keyword that is only in an event title
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM-16-03 | **Origin:** new

**Preconditions:** Signed in as the test user; an event exists with a unique made-up title keyword (e.g. `QA16Zephyr<timestamp>`) that is in no other title or venue; delete it afterwards

**Steps:**
1. Open /events.
2. Type the unique keyword into the search box "Search events, venues…".

**Expected Results:**
- Only events whose title or venue matches the keyword are shown.
- The created event is shown.

#### 2.2 TC-SCRUM-16-004 Search by a keyword that is only in an event venue
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM-16-03 | **Origin:** new

**Preconditions:** Signed in as the test user; an event exists with a unique made-up venue keyword (e.g. `QA16Arena<timestamp>`) that is in no title or other venue; delete it afterwards

**Steps:**
1. Open /events.
2. Type the venue keyword into the search box "Search events, venues…".

**Expected Results:**
- Only events whose title or venue matches the keyword are shown.
- The created event is shown.

#### 2.3 TC-SCRUM-16-005 Results update after typing stops, without extra action
**Type:** UI | **Priority:** Low | **Covers:** REQ-SCRUM-16-04 | **Origin:** new

**Preconditions:** Signed in as the test user; an event exists with a unique made-up title keyword; delete it afterwards

**Steps:**
1. Open /events.
2. Type the keyword into the search box and stop typing. Don't press Enter or click anything.

**Expected Results:**
- About 300 ms after typing stops, the results update to show only the matching events.

#### 2.4 TC-SCRUM-16-006 No-match search shows the empty state
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM-16-05 | **Origin:** new

**Preconditions:** Signed in as the test user

**Steps:**
1. Open /events.
2. Type a made-up keyword that matches nothing (e.g. `zzqq-no-such-event-98765`) into the search box.

**Expected Results:**
- The empty state "No events found" is shown.
- No error is shown.

#### 2.5 TC-SCRUM-16-007 Search is kept in the URL and survives reload
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM-16-06 | **Origin:** new

**Preconditions:** Signed in as the test user; an event exists with a unique made-up title keyword; delete it afterwards

**Steps:**
1. Open /events and search for the unique keyword.
2. Check the URL.
3. Reload the page.

**Expected Results:**
- The URL contains `search=<keyword>`.
- After the reload the same results are shown.

#### 2.6 TC-SCRUM-16-008 Clear filters restores the full list
**Type:** UI | **Priority:** Medium | **Covers:** REQ-SCRUM-16-07 | **Origin:** new

**Preconditions:** Signed in as the test user

**Steps:**
1. Open /events and note the events shown.
2. Search for a made-up keyword that matches nothing.
3. Click "Clear filters".

**Expected Results:**
- The full list is back, with the same events as in step 1.

### 3. Events API
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM-16-009 Filter events by city
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-16-08 | **Origin:** new

**Preconditions:** Valid token for the test user; at least one event with a known city (take it from GET /events)

**Steps:**
1. Send GET /events?city=<city>.

**Expected Results:**
- Status is 200.
- Every returned event has that city.

#### 3.2 TC-SCRUM-16-010 Filter events by category
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-16-09 | **Origin:** new

**Preconditions:** Valid token for the test user; at least one event with a known category (take it from GET /events)

**Steps:**
1. Send GET /events?category=<category>.

**Expected Results:**
- Status is 200.
- Every returned event has that category.

#### 3.3 TC-SCRUM-16-011 limit caps the number of returned events
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-16-10 | **Origin:** new

**Preconditions:** Valid token for the test user

**Steps:**
1. Send GET /events?limit=2.
2. Send GET /events?limit=1.

**Expected Results:**
- For each request, the number of returned events is not more than the `limit` sent.

#### 3.4 TC-SCRUM-16-012 Response has pagination fields
**Type:** API | **Priority:** Medium | **Covers:** REQ-SCRUM-16-11 | **Origin:** new

**Preconditions:** Valid token for the test user

**Steps:**
1. Send GET /events?limit=2&page=1.

**Expected Results:**
- The response has pagination with total, page, limit and totalPages.

#### 3.5 TC-SCRUM-16-013 Search by title returns the matching event
**Type:** API | **Priority:** Medium | **Covers:** REQ-SCRUM-16-12 | **Origin:** new

**Preconditions:** Valid token for the test user; an event exists with a unique made-up title; delete it afterwards

**Steps:**
1. Send GET /events?search=<that title>.

**Expected Results:**
- The matching event is returned.

#### 3.6 TC-SCRUM-16-014 Request without a token is rejected
**Type:** API | **Priority:** Medium | **Covers:** REQ-SCRUM-16-13 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /events with no Authorization header.

**Expected Results:**
- Status is 401.

#### 3.7 TC-SCRUM-16-015 Request with a bad token is rejected
**Type:** API | **Priority:** Medium | **Covers:** REQ-SCRUM-16-13 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /events with a made-up invalid token.

**Expected Results:**
- Status is 401.
