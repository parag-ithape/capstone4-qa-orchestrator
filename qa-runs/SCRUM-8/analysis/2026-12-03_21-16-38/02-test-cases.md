# Test cases: SCRUM-8

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM8-01 | TC-SCRUM8-001 |
| REQ-SCRUM8-02 | TC-SCRUM8-002 |
| REQ-SCRUM8-03 | TC-SCRUM8-003, TC-SCRUM8-004 |
| REQ-SCRUM8-04 | TC-SCRUM8-005 |
| REQ-SCRUM8-05 | TC-SCRUM8-006 |
| REQ-SCRUM8-06 | TC-SCRUM8-007 |
| REQ-SCRUM8-07 | TC-SCRUM8-008 |
| REQ-SCRUM8-08 | TC-SCRUM8-009 |
| REQ-SCRUM8-09 | TC-SCRUM8-010 |
| REQ-SCRUM8-10 | TC-SCRUM8-011 |
| REQ-SCRUM8-11 | TC-SCRUM8-012 |
| REQ-SCRUM8-12 | TC-SCRUM8-013 |

Not covered: Conflict 1 (Booking Ref format EVT-XXXXXX vs "Q-7UY9UJ") – no answer yet

## Test Scenarios

### 1. Select event and quantity
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM8-001 Book Now opens the event page
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-01 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open /events and find the event-card of the created event.
2. Click its book-now-btn.

**Expected Results:**
- "Book Now" on an event card opens that event's page (/events/{id}) - the URL is /events/{id} of the created event.

#### 1.2 TC-SCRUM8-002 Quantity stepper starts at 1
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-02 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page (/events/{id}).
2. Read the ticket quantity next to the - / + stepper.

**Expected Results:**
- The ticket quantity - / + stepper starts at 1.

#### 1.3 TC-SCRUM8-003 Stepper stops at max (lower of 10 and seats left)
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-03 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page (20 seats).
2. Click + repeatedly (more than 10 times).
3. Read the quantity and the "(max N)" label.

**Expected Results:**
- The stepper stops at "(max N)", where N is the lower of 10 and the seats left (here 10); the quantity cannot go above it.

#### 1.4 TC-SCRUM8-004 Stepper stops at seats left when below 10
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-03 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats, with seats booked through the API so that fewer than 10 remain (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Through the API, book seats on the event so that fewer than 10 are left (e.g. one booking of 10 and one of 5, leaving 5).
2. Open the event page.
3. Click + repeatedly.
4. Read the quantity and the "(max N)" label.

**Expected Results:**
- The stepper stops at "(max N)", where N is the lower of 10 and the seats left (here the seats left).

#### 1.5 TC-SCRUM8-005 Summary shows price x tickets
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-04 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Click + so the quantity is 3.
3. Read the booking summary.

**Expected Results:**
- The booking summary shows "$price x N tickets" with the known price and N = 3.

#### 1.6 TC-SCRUM8-006 Summary total equals price x quantity
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-05 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Click + so the quantity is 3.
3. Read the Total in the summary.

**Expected Results:**
- The summary Total equals price x quantity (known price x 3).

### 2. Booking form validation
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM8-007 Invalid name shows error
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-06 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Enter a 1-character Full Name, a valid email and a valid 10-digit phone.
3. Click Confirm Booking.

**Expected Results:**
- "Name must be at least 2 chars" is shown.
- No "Booking Confirmed!" is shown.

#### 2.2 TC-SCRUM8-008 Invalid email shows error
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-07 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Enter a valid Full Name, an invalid customer-email (e.g. "abc") and a valid 10-digit phone.
3. Click Confirm Booking.

**Expected Results:**
- "Enter a valid email" is shown.
- No "Booking Confirmed!" is shown.

#### 2.3 TC-SCRUM8-009 Invalid phone shows error
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-08 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Enter a valid Full Name, a valid email and a Phone Number with fewer than 10 digits (e.g. "12345").
3. Click Confirm Booking.

**Expected Results:**
- "Enter a valid 10-digit phone" is shown.
- No "Booking Confirmed!" is shown.

### 3. Confirm booking and My Bookings
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM8-010 Valid booking shows confirmation
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-09 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page.
2. Click + so the quantity is 2.
3. Enter a valid Full Name, a valid customer-email and a valid Phone Number (10 digits).
4. Click Confirm Booking.

**Expected Results:**
- "Booking Confirmed!" is shown with a Booking Ref, the customer (the name entered), the ticket count (2) and the total (known price x 2).

#### 3.2 TC-SCRUM8-011 View My Bookings shows matching booking card
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-10 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page, set quantity 2, fill valid details and click Confirm Booking.
2. Note the Booking Ref and total on the confirmation.
3. Click "View My Bookings" (/bookings).
4. Find the booking-card with the same booking-id.

**Expected Results:**
- "View My Bookings" shows a booking card with the same Booking Ref and total as on the confirmation.

#### 3.3 TC-SCRUM8-012 Available seats drop by quantity booked
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-11 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API with a unique title, a known price and 20 seats (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open the created event page and note the available seats (20).
2. Set quantity 2, fill valid details and click Confirm Booking.
3. Return to the event page (/events/{id}).

**Expected Results:**
- Back on the event page, the available seats dropped by the quantity booked (20 to 18).

### 4. Sold out
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM8-013 Event with 0 seats left shows SOLD OUT
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM8-12 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event created through the API whose seats are all booked through the API, so 0 seats are left (cleanup: delete the event through the API, its bookings are deleted with it).

**Steps:**
1. Open /events and find the event-card of the sold-out event.
2. Open the event page (/events/{id}).

**Expected Results:**
- An event with 0 seats left shows "SOLD OUT" and cannot be booked (no booking can be submitted).
