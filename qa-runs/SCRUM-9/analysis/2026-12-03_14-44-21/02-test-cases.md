# Test cases: SCRUM-9

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM9-01 | TC-SCRUM9-001 |
| REQ-SCRUM9-02 | TC-SCRUM9-002 |
| REQ-SCRUM9-03 | TC-SCRUM9-003 |
| REQ-SCRUM9-04 | TC-SCRUM9-004 |
| REQ-SCRUM9-05 | TC-SCRUM9-005 |
| REQ-SCRUM9-06 | TC-SCRUM9-006 |
| REQ-SCRUM9-07 | TC-SCRUM9-007 |
| REQ-SCRUM9-08 | TC-SCRUM9-008 |
| REQ-SCRUM9-09 | TC-SCRUM9-009 |
| REQ-SCRUM9-10 | TC-SCRUM9-010 |
| REQ-SCRUM9-11 | TC-SCRUM9-011 |
| REQ-SCRUM9-12 | TC-SCRUM9-012 |
| REQ-SCRUM9-13 | TC-SCRUM9-013 |

Not covered: none

## Test Scenarios

### 1. My Bookings and details
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM9-001 My Bookings lists both bookings as cards
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-01 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with two bookings made through the API: one for 1 ticket and one for 3 tickets. Cleanup: delete the event through the API (its bookings are deleted with it).

**Steps:**
1. Open /bookings.
2. Find the booking-card elements for the 1-ticket and the 3-ticket bookings.
3. Read the booking-id, the event and the total on each card.

**Expected Results:**
- Both bookings (1 ticket and 3 tickets) are listed as cards.
- Each card shows the booking ID, the event and the total.

#### 1.2 TC-SCRUM9-002 View Details opens the booking details page
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-02 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 1 ticket made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open /bookings.
2. Click "View Details" on the booking card.

**Expected Results:**
- /bookings/{id} opens (the ID of the clicked booking).

#### 1.3 TC-SCRUM9-003 Booking details page shows all sections
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-03 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 1 ticket made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open /bookings/{id} through "View Details" on the booking card.
2. Check the sections on the page.

**Expected Results:**
- The page shows Event Details, Customer Details, Payment Summary and Booking Information.
- Booking Information shows Booked on and Booking ID.

#### 1.4 TC-SCRUM9-004 Total Paid equals price x tickets
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-04 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with two bookings made through the API: one for 1 ticket and one for 3 tickets. Cleanup: delete the event through the API (its bookings are deleted with it).

**Steps:**
1. Open the booking details page of the 1-ticket booking and read "Total Paid" in Payment Summary.
2. Open the booking details page of the 3-ticket booking and read "Total Paid" in Payment Summary.
3. Compare each value as a number with the event price x tickets (the API returns prices as strings).

**Expected Results:**
- Payment Summary shows "Total Paid" equal to price x tickets (price x 1 and price x 3).

### 2. Refund check
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM9-005 Refund check shows the checking message before the result
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-05 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 1 ticket made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open the booking details page.
2. Click "Check eligibility for refund?".
3. Right after the click, read the refund-spinner text.
4. Wait for refund-result to appear (web-first assertion, no fixed wait).

**Expected Results:**
- "Checking your refund eligibility..." is shown for about 4 seconds before the result appears.

#### 2.2 TC-SCRUM9-006 1-ticket booking is eligible for refund
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-06 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 1 ticket made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open the booking details page of the 1-ticket booking.
2. Click "Check eligibility for refund?".
3. Wait for the result.

**Expected Results:**
- The refund check ends with "Eligible for refund. Single-ticket bookings qualify for a full refund."

#### 2.3 TC-SCRUM9-007 3-ticket booking is not eligible for refund
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-07 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open the booking details page of the 3-ticket booking.
2. Click "Check eligibility for refund?".
3. Wait for the result.

**Expected Results:**
- The refund check ends with "Not eligible for refund. Group bookings (3 tickets) are non-refundable."

### 3. Cancel booking
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM9-008 Cancel Booking asks for confirmation
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-08 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open /bookings.
2. Click "Cancel Booking" (cancel-booking-btn) on the 3-ticket booking card.

**Expected Results:**
- A confirmation is shown with "This action cannot be undone."

#### 3.2 TC-SCRUM9-009 Confirming the cancellation shows a success message
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-09 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open /bookings.
2. Click "Cancel Booking" on the 3-ticket booking card.
3. Click "Yes, cancel it" (confirm-dialog-yes).
4. Read the toast right after the click (it closes after 4.5 s).

**Expected Results:**
- "Booking cancelled successfully" is shown.

#### 3.3 TC-SCRUM9-010 Cancelled booking is no longer listed in My Bookings
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-10 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with two bookings made through the API: one for 1 ticket and one for 3 tickets. Cleanup: delete the event through the API (its bookings are deleted with it).

**Steps:**
1. Open /bookings.
2. Cancel the 3-ticket booking with "Cancel Booking" and "Yes, cancel it".
3. Check the booking cards on /bookings.

**Expected Results:**
- The cancelled booking is no longer listed in My Bookings.

#### 3.4 TC-SCRUM9-011 Available seats go back up by 3 after cancelling
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-11 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Open /events/{id} and note the available seats.
2. Open /bookings and cancel the 3-ticket booking with "Cancel Booking" and "Yes, cancel it".
3. Open /events/{id} again and read the available seats.

**Expected Results:**
- The available seats of the event go back up by 3.

### 4. Cancelled booking
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM9-012 Cancelled booking URL shows Booking not found
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-12 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Note the booking ID of the 3-ticket booking.
2. Cancel the booking from /bookings with "Cancel Booking" and "Yes, cancel it".
3. Open /bookings/{id} with the noted ID.

**Expected Results:**
- "Booking not found" is shown.

#### 4.2 TC-SCRUM9-013 Back to My Bookings returns to the list
**Type:** UI | **Priority:** High | **Covers:** REQ-SCRUM9-13 | **Origin:** new

**Preconditions:** Logged in with the test account; a custom event with a unique title (timestamp), a known price and 20 seats, with one booking for 3 tickets made through the API. Cleanup: delete the event through the API (its booking is deleted with it).

**Steps:**
1. Cancel the 3-ticket booking and open its /bookings/{id} URL ("Booking not found" is shown).
2. Click "<- Back to My Bookings".

**Expected Results:**
- The My Bookings list is shown (/bookings).

## Notes from exploring
- The browser session opened by the seed file was not logged in (/bookings redirected to /login), so no booking pages were explored. The cases are written from the requirements only.
