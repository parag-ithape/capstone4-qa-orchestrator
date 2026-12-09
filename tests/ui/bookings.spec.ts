// Module: Bookings (/events, /events/{id} booking form, /bookings, /bookings/{id}, /admin/bookings)
// Stories: SCRUM-8, SCRUM-9, SCRUM-11 (test cases in qa-runs/<KEY>/analysis/<latest>/02-test-cases.md)
import type { APIRequestContext } from '@playwright/test';
import { endpoints } from '../../config/endpoints.config';
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { messages } from '../../config/messages.config';
import { data, futureEventDate, uniqueEventTitle } from '../../config/testData.config';
import { EventsPage } from '../../pages/EventsPage';
import { EventDetailsPage } from '../../pages/EventDetailsPage';
import { BookingsPage } from '../../pages/BookingsPage';
import { BookingDetailsPage } from '../../pages/BookingDetailsPage';
import { AdminBookingsPage } from '../../pages/AdminBookingsPage';

const { booking, manageBookings } = data;

// Events created by a test are deleted through the API afterwards; their bookings go with them (SCRUM-8 cleanup).
// SCRUM-11 tests also clear all bookings of the account first (DELETE /bookings, SCRUM-11 cleanup).
let createdIds: number[] = [];
let clearBookingsAfter = false;

// Cleanup only: a dropped connection here (seen on CI as ECONNRESET) must not fail a test whose checks passed.
test.afterEach(async ({ authApi }) => {
  if (clearBookingsAfter) await authApi.delete(endpoints.bookings.clearAll);
  clearBookingsAfter = false;
  for (const id of createdIds) {
    await authApi.delete(endpoints.events.byId(id)).catch((e: Error) => console.warn(`cleanup: DELETE event ${id} failed: ${e.message.split('\n')[0]}`));
  }
  createdIds = [];
});

/** Precondition: a custom event (unique title, known price, given seats) created with POST /events. */
async function createEvent(authApi: APIRequestContext, totalSeats: number): Promise<{ id: number; title: string }> {
  const { title } = uniqueEventTitle(booking.titlePrefix);
  const { category, city, venue } = data.events.default;
  const response = await authApi.post(endpoints.events.create, {
    data: { title, description: '', category, city, venue, price: booking.price, totalSeats, eventDate: futureEventDate().date.toISOString() },
  });
  expect(response.status()).toBe(201);
  const id = ((await response.json()) as { data: { id: number } }).data.id;
  createdIds.push(id);
  return { id, title };
}

/** Precondition (TC-SCRUM8-004, 013, SCRUM-9): books `quantity` tickets with POST /bookings and returns the booking id. */
async function bookThroughApi(authApi: APIRequestContext, eventId: number, quantity: number): Promise<number> {
  const response = await authApi.post(endpoints.bookings.create, {
    data: { eventId, customerName: booking.customer.name, customerEmail: uniqueEmail(), customerPhone: booking.customer.phone, quantity },
  });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { data: { id: number } }).data.id;
}

/** A price as the app writes it, e.g. "$300". */
const money = (amount: number) => `$${amount}`;

/** SCRUM-11 precondition: clears all bookings (DELETE /bookings) and marks them to be cleared again after the test. */
async function clearAllBookings(authApi: APIRequestContext): Promise<void> {
  clearBookingsAfter = true;
  const response = await authApi.delete(endpoints.bookings.clearAll);
  expect(response.ok()).toBe(true);
}

/** SCRUM-11 precondition: a custom event (price $100) with three bookings of 1, 2 and 3 tickets, made through the API. */
async function createEventWithBookings(authApi: APIRequestContext): Promise<{ id: number; title: string }> {
  clearBookingsAfter = true;
  const { title } = uniqueEventTitle(manageBookings.titlePrefix);
  const { category, city, venue } = data.events.default;
  const response = await authApi.post(endpoints.events.create, {
    data: { title, description: '', category, city, venue, price: manageBookings.price, totalSeats: manageBookings.totalSeats, eventDate: futureEventDate().date.toISOString() },
  });
  expect(response.status()).toBe(201);
  const id = ((await response.json()) as { data: { id: number } }).data.id;
  createdIds.push(id);
  for (const quantity of manageBookings.quantities) await bookThroughApi(authApi, id, quantity);
  return { id, title };
}

test.describe('Bookings', () => {
  test.describe('Valid scenarios', () => {
    // ---------- SCRUM-8: book a ticket ----------

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-01
    test('TC-SCRUM8-001 Book Now opens the event page', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      const events = new EventsPage(signedInPage);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open /events and find the event-card of the created event.', async () => {
        await events.goto();
        await expect(events.bookNowButton(title)).toBeVisible();
      });

      await test.step('2. Click its book-now-btn.', async () => {
        await events.bookNow(title);
      });

      // Expected: "Book Now" on an event card opens that event's page (/events/{id}).
      await expect(signedInPage).toHaveURL(new RegExp(`/events/${id}$`));
      await expect(details.heading(title)).toBeVisible();
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-02
    test('TC-SCRUM8-002 Quantity stepper starts at 1', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Read the ticket quantity next to the - / + stepper.', async () => {
        // Expected: the ticket quantity - / + stepper starts at 1.
        await expect(details.ticketCount()).toHaveText('1');
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-03
    test('TC-SCRUM8-003 Stepper stops at max (lower of 10 and seats left)', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page (20 seats).', async () => {
        await details.goto();
      });

      await test.step('2. Click + repeatedly (more than 10 times).', async () => {
        // "+" is disabled at the maximum, so increaseToMax() clicks while it is enabled (at most 12 clicks).
        await details.increaseToMax();
      });

      await test.step('3. Read the quantity and the "(max N)" label.', async () => {
        // Expected: the stepper stops at "(max N)", N = lower of 10 and the seats left (here 10).
        await expect(details.message(messages.pageText.booking.maxTickets(10))).toBeVisible();
        await expect(details.ticketCount()).toHaveText('10');
        await expect(details.plusButton()).toBeDisabled();
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-03
    test('TC-SCRUM8-004 Stepper stops at seats left when below 10', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);
      const seatsLeft = booking.fewSeats;

      await test.step('1. Through the API, book seats on the event so that fewer than 10 are left (one booking of 10 and one of 5, leaving 5).', async () => {
        await bookThroughApi(authApi, id, 10);
        await bookThroughApi(authApi, id, booking.totalSeats - 10 - seatsLeft);
      });

      await test.step('2. Open the event page.', async () => {
        await details.goto();
      });

      await test.step('3. Click + repeatedly.', async () => {
        await details.increaseToMax();
      });

      await test.step('4. Read the quantity and the "(max N)" label.', async () => {
        // Expected: the stepper stops at "(max N)", N = lower of 10 and the seats left (here 5).
        await expect(details.message(messages.pageText.booking.maxTickets(seatsLeft))).toBeVisible();
        await expect(details.ticketCount()).toHaveText(String(seatsLeft));
        await expect(details.plusButton()).toBeDisabled();
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-04
    test('TC-SCRUM8-005 Summary shows price x tickets', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Click + so the quantity is 3.', async () => {
        await details.setQuantity(booking.summaryQuantity);
      });

      await test.step('3. Read the booking summary.', async () => {
        // Expected: the booking summary shows "$price x N tickets" (known price, N = 3).
        await expect(details.summaryLine(messages.pageText.booking.summaryLine(booking.price, booking.summaryQuantity))).toBeVisible();
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-05
    test('TC-SCRUM8-006 Summary total equals price x quantity', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Click + so the quantity is 3.', async () => {
        await details.setQuantity(booking.summaryQuantity);
      });

      await test.step('3. Read the Total in the summary.', async () => {
        // Expected: the summary Total equals price x quantity (known price x 3).
        await expect(details.row('Total')).toContainText(money(booking.price * booking.summaryQuantity));
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-09
    test('TC-SCRUM8-010 Valid booking shows confirmation', { tag: ['@ui', '@SCRUM-8', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Click + so the quantity is 2.', async () => {
        await details.setQuantity(booking.bookQuantity);
      });

      await test.step('3. Enter a valid Full Name, a valid customer-email and a valid Phone Number (10 digits).', async () => {
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
      });

      await test.step('4. Click Confirm Booking.', async () => {
        await details.confirmBooking();
      });

      // Expected: "Booking Confirmed!" with a Booking Ref, the customer, the ticket count (2) and the total (price x 2).
      // The Booking Ref format is not checked (open conflict 1 in 01-requirements.md).
      await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      await expect(details.bookingRef()).toHaveText(/\S+/);
      await expect(details.row('Customer')).toContainText(booking.customer.name);
      await expect(details.row('Tickets')).toContainText(String(booking.bookQuantity));
      await expect(details.row('Total')).toContainText(money(booking.price * booking.bookQuantity));
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-10
    test('TC-SCRUM8-011 View My Bookings shows matching booking card', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);
      const bookings = new BookingsPage(signedInPage);
      let bookingRef = '';
      let total = '';

      await test.step('1. Open the created event page, set quantity 2, fill valid details and click Confirm Booking.', async () => {
        await details.goto();
        await details.setQuantity(booking.bookQuantity);
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      });

      await test.step('2. Note the Booking Ref and total on the confirmation.', async () => {
        await expect(details.bookingRef()).toHaveText(/\S+/);
        bookingRef = ((await details.bookingRef().textContent()) ?? '').trim();
        total = money(booking.price * booking.bookQuantity);
        await expect(details.row('Total')).toContainText(total);
      });

      await test.step('3. Click "View My Bookings" (/bookings).', async () => {
        await details.viewMyBookings();
        await bookings.waitForReady();
      });

      await test.step('4. Find the booking-card with the same booking-id.', async () => {
        // Expected: a booking card with the same Booking Ref and total as on the confirmation.
        await expect(bookings.cardRef(bookingRef)).toHaveText(bookingRef);
        await expect(bookings.card(bookingRef)).toContainText(total);
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-11
    test('TC-SCRUM8-012 Available seats drop by quantity booked', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page and note the available seats (20).', async () => {
        await details.goto();
        await expect(details.seats()).toHaveText(messages.pageText.booking.seats(booking.totalSeats, booking.totalSeats));
      });

      await test.step('2. Set quantity 2, fill valid details and click Confirm Booking.', async () => {
        await details.setQuantity(booking.bookQuantity);
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      });

      await test.step('3. Return to the event page (/events/{id}).', async () => {
        await details.goto();
        // Expected: the available seats dropped by the quantity booked (20 to 18).
        await expect(details.seats()).toHaveText(messages.pageText.booking.seats(booking.totalSeats - booking.bookQuantity, booking.totalSeats));
      });
    });

    // ---------- SCRUM-9: My Bookings, booking details, refund check, cancel ----------

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-01
    test('TC-SCRUM9-001 My Bookings lists both bookings as cards', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      const singleId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const groupId = await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);
      const single = bookings.bookingCard(title, booking.singleQuantity);
      const group = bookings.bookingCard(title, booking.groupQuantity);

      await test.step('1. Open /bookings.', async () => {
        await bookings.goto();
      });

      await test.step('2. Find the booking-card elements for the 1-ticket and the 3-ticket bookings.', async () => {
        // Expected: both bookings (1 ticket and 3 tickets) are listed as cards.
        await expect(single).toBeVisible();
        await expect(group).toBeVisible();
      });

      await test.step('3. Read the booking-id, the event and the total on each card.', async () => {
        // Expected: each card shows the booking ID, the event and the total.
        await expect(bookings.cardBookingId(single)).toHaveText(`#${singleId}`);
        await expect(single.getByRole('heading', { name: title, exact: true })).toBeVisible();
        await expect(single).toContainText(money(booking.price * booking.singleQuantity));
        await expect(bookings.cardBookingId(group)).toHaveText(`#${groupId}`);
        await expect(group.getByRole('heading', { name: title, exact: true })).toBeVisible();
        await expect(group).toContainText(money(booking.price * booking.groupQuantity));
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-02
    test('TC-SCRUM9-002 View Details opens the booking details page', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const bookings = new BookingsPage(signedInPage);

      await test.step('1. Open /bookings.', async () => {
        await bookings.goto();
      });

      await test.step('2. Click "View Details" on the booking card.', async () => {
        await bookings.viewDetails(bookings.bookingCard(title, booking.singleQuantity));
      });

      // Expected: /bookings/{id} opens (the ID of the clicked booking).
      await expect(signedInPage).toHaveURL(new RegExp(`/bookings/${bookingId}$`));
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-03
    test('TC-SCRUM9-003 Booking details page shows all sections', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const bookings = new BookingsPage(signedInPage);
      const details = new BookingDetailsPage(signedInPage, bookingId);
      const text = messages.pageText.bookingDetails;

      await test.step('1. Open /bookings/{id} through "View Details" on the booking card.', async () => {
        await bookings.goto();
        await bookings.viewDetails(bookings.bookingCard(title, booking.singleQuantity));
        await details.waitForReady();
      });

      await test.step('2. Check the sections on the page.', async () => {
        // Expected: Event Details, Customer Details, Payment Summary and Booking Information are shown.
        await expect(details.section(text.eventDetails)).toBeVisible();
        await expect(details.section(text.customerDetails)).toBeVisible();
        await expect(details.section(text.paymentSummary)).toBeVisible();
        await expect(details.section(text.bookingInformation)).toBeVisible();
        // Expected: Booking Information shows Booked on and Booking ID.
        await expect(details.label(text.bookedOn)).toBeVisible();
        await expect(details.label(text.bookingId)).toBeVisible();
        await expect(details.label(`#${bookingId}`)).toBeVisible();
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-04
    test('TC-SCRUM9-004 Total Paid equals price x tickets', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const singleId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const groupId = await bookThroughApi(authApi, id, booking.groupQuantity);
      const singleDetails = new BookingDetailsPage(signedInPage, singleId);
      const groupDetails = new BookingDetailsPage(signedInPage, groupId);
      let singleTotal = 0;
      let groupTotal = 0;

      await test.step('1. Open the booking details page of the 1-ticket booking and read "Total Paid" in Payment Summary.', async () => {
        await singleDetails.goto();
        await expect(singleDetails.totalPaid()).toContainText(messages.pageText.bookingDetails.totalPaid);
        singleTotal = await singleDetails.totalPaidAmount();
      });

      await test.step('2. Open the booking details page of the 3-ticket booking and read "Total Paid" in Payment Summary.', async () => {
        await groupDetails.goto();
        await expect(groupDetails.totalPaid()).toContainText(messages.pageText.bookingDetails.totalPaid);
        groupTotal = await groupDetails.totalPaidAmount();
      });

      await test.step('3. Compare each value as a number with the event price x tickets.', async () => {
        // Expected: "Total Paid" equals price x tickets (price x 1 and price x 3).
        expect(singleTotal).toBe(booking.price * booking.singleQuantity);
        expect(groupTotal).toBe(booking.price * booking.groupQuantity);
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-05
    test('TC-SCRUM9-005 Refund check shows the checking message before the result', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const details = new BookingDetailsPage(signedInPage, bookingId);

      await test.step('1. Open the booking details page.', async () => {
        await details.goto();
      });

      await test.step('2. Click "Check eligibility for refund?".', async () => {
        await details.checkRefund();
      });

      await test.step('3. Right after the click, read the refund-spinner text.', async () => {
        // Expected: "Checking your refund eligibility..." is shown before the result appears.
        await expect(details.refundSpinner()).toHaveText(messages.pageText.bookingDetails.refundChecking);
      });

      await test.step('4. Wait for refund-result to appear.', async () => {
        // The check takes about 4 s, so the result gets a longer timeout; the spinner is gone once it is shown.
        await expect(details.refundResult()).toBeVisible({ timeout: 10_000 });
        await expect(details.refundSpinner()).toBeHidden();
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-06
    test('TC-SCRUM9-006 1-ticket booking is eligible for refund', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.singleQuantity);
      const details = new BookingDetailsPage(signedInPage, bookingId);

      await test.step('1. Open the booking details page of the 1-ticket booking.', async () => {
        await details.goto();
      });

      await test.step('2. Click "Check eligibility for refund?".', async () => {
        await details.checkRefund();
      });

      await test.step('3. Wait for the result.', async () => {
        // Expected: "Eligible for refund. Single-ticket bookings qualify for a full refund."
        await expect(details.refundResult()).toHaveText(messages.pageText.bookingDetails.refundEligible, { timeout: 10_000 });
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-07
    test('TC-SCRUM9-007 3-ticket booking is not eligible for refund', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.groupQuantity);
      const details = new BookingDetailsPage(signedInPage, bookingId);

      await test.step('1. Open the booking details page of the 3-ticket booking.', async () => {
        await details.goto();
      });

      await test.step('2. Click "Check eligibility for refund?".', async () => {
        await details.checkRefund();
      });

      await test.step('3. Wait for the result.', async () => {
        // Expected: "Not eligible for refund. Group bookings (3 tickets) are non-refundable."
        await expect(details.refundResult()).toHaveText(messages.pageText.bookingDetails.refundNotEligible, { timeout: 10_000 });
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-08
    test('TC-SCRUM9-008 Cancel Booking asks for confirmation', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);

      await test.step('1. Open /bookings.', async () => {
        await bookings.goto();
      });

      await test.step('2. Click "Cancel Booking" on the 3-ticket booking card.', async () => {
        await bookings.startCancel(bookings.bookingCard(title, booking.groupQuantity));
      });

      // Expected: a confirmation is shown with "This action cannot be undone."
      await expect(bookings.confirmDialog()).toBeVisible();
      await expect(bookings.confirmDialog()).toContainText(messages.pageText.booking.cancelWarning);
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-09
    test('TC-SCRUM9-009 Confirming the cancellation shows a success message', { tag: ['@ui', '@SCRUM-9', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);

      await test.step('1. Open /bookings.', async () => {
        await bookings.goto();
      });

      await test.step('2. Click "Cancel Booking" on the 3-ticket booking card.', async () => {
        await bookings.startCancel(bookings.bookingCard(title, booking.groupQuantity));
      });

      await test.step('3. Click "Yes, cancel it".', async () => {
        await bookings.confirmCancel();
      });

      await test.step('4. Read the toast right after the click.', async () => {
        // Expected: "Booking cancelled successfully" is shown.
        await expect(bookings.message(messages.success.booking.cancelled)).toBeVisible();
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-10
    test('TC-SCRUM9-010 Cancelled booking is no longer listed in My Bookings', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      await bookThroughApi(authApi, id, booking.singleQuantity);
      await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);
      const group = bookings.bookingCard(title, booking.groupQuantity);

      await test.step('1. Open /bookings.', async () => {
        await bookings.goto();
        await expect(group).toHaveCount(1);
      });

      await test.step('2. Cancel the 3-ticket booking with "Cancel Booking" and "Yes, cancel it".', async () => {
        await bookings.cancelBooking(group);
      });

      await test.step('3. Check the booking cards on /bookings.', async () => {
        // Expected: the cancelled booking is no longer listed in My Bookings.
        await expect(group).toHaveCount(0);
        await expect(bookings.bookingCard(title, booking.singleQuantity)).toHaveCount(1);
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-11
    test('TC-SCRUM9-011 Available seats go back up by 3 after cancelling', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      await bookThroughApi(authApi, id, booking.groupQuantity);
      const event = new EventDetailsPage(signedInPage, id);
      const bookings = new BookingsPage(signedInPage);
      let before = 0;

      await test.step('1. Open /events/{id} and note the available seats.', async () => {
        await event.goto();
        before = await event.availableSeats();
      });

      await test.step('2. Open /bookings and cancel the 3-ticket booking with "Cancel Booking" and "Yes, cancel it".', async () => {
        const group = bookings.bookingCard(title, booking.groupQuantity);
        await bookings.goto();
        await bookings.cancelBooking(group);
        await expect(group).toHaveCount(0);
      });

      await test.step('3. Open /events/{id} again and read the available seats.', async () => {
        await event.goto();
        // Expected: the available seats of the event go back up by 3.
        await expect(event.seats()).toHaveText(messages.pageText.booking.seats(before + booking.groupQuantity, booking.totalSeats));
      });
    });

    // ---------- SCRUM-11: Manage Bookings (admin), clear all bookings, booking limit ----------

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-01
    test('TC-SCRUM11-001 Manage Bookings shows "3 total bookings"', { tag: ['@ui', '@SCRUM-11', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      await clearAllBookings(authApi);
      await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open Admin > Manage Bookings (/admin/bookings).', async () => {
        await admin.goto();
      });

      // Expected: Manage Bookings shows "3 total bookings".
      await expect(admin.message(messages.pageText.manageBookings.totalBookings(3))).toBeVisible();
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-02
    test('TC-SCRUM11-002 Each Manage Bookings row shows reference, event, customer, tickets, total, status and booking date', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
      });

      await test.step('2. Look at each booking row in the list.', async () => {
        // Expected: each row shows the booking's reference, event, customer, tickets, total, status and booking date.
        for (const quantity of manageBookings.quantities) {
          const total = money(manageBookings.price * quantity);
          const row = admin.row(title, total);
          await expect(admin.referenceCell(row)).toBeVisible();
          await expect(admin.cellContaining(row, title)).toBeVisible();
          await expect(admin.cellContaining(row, booking.customer.name)).toBeVisible();
          await expect(admin.cellExact(row, String(quantity))).toBeVisible();
          await expect(admin.cellExact(row, total)).toBeVisible();
          await expect(admin.statusCell(row, messages.pageText.manageBookings.confirmed)).toBeVisible();
          await expect(admin.dateCell(row)).toBeVisible();
        }
      });
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-03
    test('TC-SCRUM11-003 Status filter offers All Statuses, Confirmed and Cancelled', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
      });

      await test.step('2. Open the status select and read its options.', async () => {
        // Expected: the status filter offers All Statuses, Confirmed and Cancelled.
        await expect(admin.statusOptions()).toHaveText([...messages.pageText.manageBookings.statusOptions]);
      });
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-04
    test('TC-SCRUM11-004 Choosing Confirmed shows only bookings with that status', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);
      const confirmed = messages.pageText.manageBookings.confirmed;

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
        await expect(admin.rows().filter({ hasText: title })).toHaveCount(manageBookings.quantities.length);
      });

      await test.step('2. Choose "Confirmed" in the status select.', async () => {
        await admin.filterByStatus(confirmed);
      });

      // Expected: only bookings with that status are shown: every visible row has status Confirmed.
      await expect(admin.rowsWithStatus(confirmed).filter({ hasText: title })).toHaveCount(manageBookings.quantities.length);
      await expect(admin.rowsWithoutStatus(confirmed)).toHaveCount(0);
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-06
    test('TC-SCRUM11-006 View opens the booking\'s details page', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);
      const row = admin.row(title, money(manageBookings.price * manageBookings.quantities[0]));
      let reference = '';

      await test.step('1. Open /admin/bookings and note the reference of the first booking row.', async () => {
        await admin.goto();
        reference = await admin.reference(row);
        expect(reference).not.toBe('');
      });

      await test.step('2. Click "View" on that row.', async () => {
        await admin.view(row);
      });

      // Expected: that booking's details open and show the same booking reference.
      // The app opens a dialog "Booking — <ref>" on /admin/bookings, not a separate page (see 03-run-results.md notes).
      await expect(admin.bookingDialog(reference)).toBeVisible();
      await expect(admin.bookingDialog(reference)).toContainText(reference);
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-07
    test('TC-SCRUM11-007 Cancel asks for confirmation', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
      });

      await test.step('2. Click "Cancel" on a booking row.', async () => {
        await admin.startCancel(admin.row(title, money(manageBookings.price * manageBookings.quantities[0])));
      });

      // Expected: the page asks for confirmation (confirm dialog with the Yes button confirm-dialog-yes).
      await expect(admin.confirmYesButton()).toBeVisible();
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-08
    test('TC-SCRUM11-008 Confirming the cancel shows "Booking cancelled"', { tag: ['@ui', '@SCRUM-11', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
      });

      await test.step('2. Click "Cancel" on a booking row.', async () => {
        await admin.startCancel(admin.row(title, money(manageBookings.price * manageBookings.quantities[0])));
      });

      await test.step('3. Click the confirm dialog Yes button (confirm-dialog-yes).', async () => {
        await admin.confirmCancel();
      });

      await test.step('4. Read the toast right after confirming (toasts close after 4.5 s).', async () => {
        // Expected: "Booking cancelled" is shown.
        await expect(admin.toast(messages.success.manageBookings.cancelled)).toBeVisible();
      });
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-09
    test('TC-SCRUM11-009 After the cancel the total drops from 3 to 2 bookings', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await clearAllBookings(authApi);
      const { title } = await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings and check it shows "3 total bookings".', async () => {
        await admin.goto();
        await expect(admin.message(messages.pageText.manageBookings.totalBookings(3))).toBeVisible();
      });

      await test.step('2. Click "Cancel" on a booking row.', async () => {
        await admin.startCancel(admin.row(title, money(manageBookings.price * manageBookings.quantities[0])));
      });

      await test.step('3. Confirm with the Yes button (confirm-dialog-yes).', async () => {
        await admin.confirmCancel();
      });

      // Expected: the total drops from 3 to 2 bookings ("2 total bookings").
      await expect(admin.message(messages.pageText.manageBookings.totalBookings(2))).toBeVisible();
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-10
    test('TC-SCRUM11-010 Clear all bookings opens the browser dialog', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await createEventWithBookings(authApi);
      const bookings = new BookingsPage(signedInPage);
      let dialogMessage = '';

      await test.step('1. Open My Bookings (/bookings).', async () => {
        await bookings.goto();
      });

      await test.step('2. Register a dialog handler (native browser dialog) that dismisses it, so no data is cleared.', async () => {
        // The handler is registered inside clearAll(), right before the click in step 3.
      });

      await test.step('3. Click "Clear all bookings".', async () => {
        dialogMessage = await bookings.clearAll(false);
      });

      // Expected: the browser dialog "Clear all your bookings? This cannot be undone." opens.
      expect(dialogMessage).toBe(messages.pageText.myBookings.clearAllDialog);
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-11
    test('TC-SCRUM11-011 Accepting the clear-all dialog leaves My Bookings showing "No bookings yet"', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await createEventWithBookings(authApi);
      const bookings = new BookingsPage(signedInPage);

      await test.step('1. Open My Bookings (/bookings).', async () => {
        await bookings.goto();
      });

      await test.step('2. Register a dialog handler that accepts the native browser dialog.', async () => {
        // The handler is registered inside clearAll(), right before the click in step 3.
      });

      await test.step('3. Click "Clear all bookings".', async () => {
        await bookings.clearAll(true);
      });

      // Expected: My Bookings shows "No bookings yet".
      await expect(bookings.emptyState(messages.pageText.myBookings.noBookingsYet)).toBeVisible();
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-12
    test('TC-SCRUM11-012 A 10th booking succeeds and the booking count stays at 9', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await clearAllBookings(authApi);
      const { id } = await createEvent(authApi, manageBookings.totalSeats);
      for (let i = 0; i < manageBookings.bookingLimit; i++) await bookThroughApi(authApi, id, manageBookings.limitQuantity);
      const details = new EventDetailsPage(signedInPage, id);
      const bookings = new BookingsPage(signedInPage);

      await test.step('1. Make a 10th booking on the same custom event (through the booking form).', async () => {
        await details.goto();
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        // Expected: the 10th booking succeeds.
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      });

      await test.step('2. Open My Bookings (/bookings) and count the booking cards (booking-card).', async () => {
        await bookings.goto();
        // Expected: the booking count stays at 9.
        await expect(bookings.cards()).toHaveCount(manageBookings.bookingLimit);
      });
    });

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-13
    test('TC-SCRUM11-013 After a 10th booking the oldest booking is gone', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await clearAllBookings(authApi);
      const { id } = await createEvent(authApi, manageBookings.totalSeats);
      const bookingIds: number[] = [];
      for (let i = 0; i < manageBookings.bookingLimit; i++) bookingIds.push(await bookThroughApi(authApi, id, manageBookings.limitQuantity));
      const oldestId = bookingIds[0];
      const details = new EventDetailsPage(signedInPage, id);
      const bookings = new BookingsPage(signedInPage);
      let newRef = '';

      await test.step('1. Make a 10th booking on the same custom event.', async () => {
        await details.goto();
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
        newRef = ((await details.bookingRef().textContent()) ?? '').trim();
      });

      await test.step('2. Open My Bookings (/bookings) and read the booking references (booking-id).', async () => {
        await bookings.goto();
        await expect(bookings.card(newRef)).toBeVisible();
        // Expected: the oldest booking is gone: its reference is no longer listed.
        await expect(bookings.cardByBookingId(oldestId)).toHaveCount(0);
      });
    });
  });

  test.describe('Invalid scenarios', () => {
    // ---------- SCRUM-8: booking form validation, sold out ----------

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-06
    test('TC-SCRUM8-007 Invalid name shows error', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Enter a 1-character Full Name, a valid email and a valid 10-digit phone.', async () => {
        await details.fillCustomer({ name: booking.badDetails.name, email: uniqueEmail(), phone: booking.customer.phone });
      });

      await test.step('3. Click Confirm Booking.', async () => {
        await details.confirmBooking();
      });

      // Expected: "Name must be at least 2 chars" is shown; no "Booking Confirmed!".
      await expect(details.message(messages.validation.booking.nameTooShort)).toBeVisible();
      await expect(details.confirmationHeading(messages.success.booking.confirmed)).toHaveCount(0);
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-07
    test('TC-SCRUM8-008 Invalid email shows error', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Enter a valid Full Name, an invalid customer-email (e.g. "abc") and a valid 10-digit phone.', async () => {
        await details.fillCustomer({ name: booking.customer.name, email: booking.badDetails.email, phone: booking.customer.phone });
      });

      await test.step('3. Click Confirm Booking.', async () => {
        await details.confirmBooking();
      });

      // Expected: "Enter a valid email" is shown; no "Booking Confirmed!".
      await expect(details.message(messages.validation.booking.invalidEmail)).toBeVisible();
      await expect(details.confirmationHeading(messages.success.booking.confirmed)).toHaveCount(0);
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-08
    test('TC-SCRUM8-009 Invalid phone shows error', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the created event page.', async () => {
        await details.goto();
      });

      await test.step('2. Enter a valid Full Name, a valid email and a Phone Number with fewer than 10 digits (e.g. "12345").', async () => {
        await details.fillCustomer({ name: booking.customer.name, email: uniqueEmail(), phone: booking.badDetails.phone });
      });

      await test.step('3. Click Confirm Booking.', async () => {
        await details.confirmBooking();
      });

      // Expected: "Enter a valid 10-digit phone" is shown; no "Booking Confirmed!".
      await expect(details.message(messages.validation.booking.invalidPhone)).toBeVisible();
      await expect(details.confirmationHeading(messages.success.booking.confirmed)).toHaveCount(0);
    });

    // Jira: SCRUM-8 | Covers: REQ-SCRUM8-12
    test('TC-SCRUM8-013 Event with 0 seats left shows SOLD OUT', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.soldOutSeats);
      await bookThroughApi(authApi, id, booking.soldOutSeats);
      const events = new EventsPage(signedInPage);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open /events and find the event-card of the sold-out event.', async () => {
        await events.goto();
        // Expected: "SOLD OUT" is shown and the card's booking link is disabled.
        await expect(events.soldOutBadge(title)).toBeVisible();
        await expect(events.bookNowButton(title)).toHaveAttribute('aria-disabled', 'true');
      });

      await test.step('2. Open the event page (/events/{id}).', async () => {
        await details.goto();
      });

      // Expected: an event with 0 seats left shows "SOLD OUT" and cannot be booked.
      await expect(details.message(messages.pageText.booking.soldOut)).toBeVisible();
      await expect(details.soldOutButton()).toBeDisabled();
      await expect(details.plusButton()).toBeDisabled();
      await expect(details.confirmBookingButton()).toHaveCount(0);
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-12
    test('TC-SCRUM9-012 Cancelled booking URL shows Booking not found', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);
      const group = bookings.bookingCard(title, booking.groupQuantity);
      let bookingId = '';

      await test.step('1. Note the booking ID of the 3-ticket booking.', async () => {
        await bookings.goto();
        bookingId = ((await bookings.cardBookingId(group).textContent()) ?? '').replace('#', '').trim();
        expect(bookingId).toMatch(/^\d+$/);
      });

      await test.step('2. Cancel the booking from /bookings with "Cancel Booking" and "Yes, cancel it".', async () => {
        await bookings.cancelBooking(group);
        await expect(group).toHaveCount(0);
      });

      await test.step('3. Open /bookings/{id} with the noted ID.', async () => {
        const details = new BookingDetailsPage(signedInPage, bookingId);
        await details.goto();
        // Expected: "Booking not found" is shown.
        await expect(details.notFoundHeading(messages.pageText.bookingDetails.notFound)).toBeVisible();
      });
    });

    // Jira: SCRUM-9 | Covers: REQ-SCRUM9-13
    test('TC-SCRUM9-013 Back to My Bookings returns to the list', { tag: ['@ui', '@SCRUM-9', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id, title } = await createEvent(authApi, booking.totalSeats);
      const bookingId = await bookThroughApi(authApi, id, booking.groupQuantity);
      const bookings = new BookingsPage(signedInPage);
      const details = new BookingDetailsPage(signedInPage, bookingId);

      await test.step('1. Cancel the 3-ticket booking and open its /bookings/{id} URL ("Booking not found" is shown).', async () => {
        const group = bookings.bookingCard(title, booking.groupQuantity);
        await bookings.goto();
        await bookings.cancelBooking(group);
        await expect(group).toHaveCount(0);
        await details.goto();
        await expect(details.notFoundHeading(messages.pageText.bookingDetails.notFound)).toBeVisible();
      });

      await test.step('2. Click "<- Back to My Bookings".', async () => {
        await details.backToBookings();
      });

      // Expected: the My Bookings list is shown (/bookings).
      await expect(signedInPage).toHaveURL(/\/bookings$/);
      await expect(bookings.heading()).toBeVisible();
    });
    // ---------- SCRUM-11: Manage Bookings filter with no match ----------

    // Jira: SCRUM-11 | Covers: REQ-SCRUM11-05
    test('TC-SCRUM11-005 A filter with no matching bookings shows "No bookings found"', { tag: ['@ui', '@SCRUM-11', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      await createEventWithBookings(authApi);
      const admin = new AdminBookingsPage(signedInPage);

      await test.step('1. Open /admin/bookings.', async () => {
        await admin.goto();
      });

      await test.step('2. Choose "Cancelled" in the status select (no booking matches).', async () => {
        await admin.filterByStatus(messages.pageText.manageBookings.cancelled);
      });

      // Expected: "No bookings found" is shown.
      await expect(admin.message(messages.pageText.manageBookings.noBookingsFound)).toBeVisible();
    });
  });
});
