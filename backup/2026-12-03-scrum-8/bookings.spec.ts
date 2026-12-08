// Module: Bookings (/events, /events/{id} booking form, /bookings, /bookings/{id})
// Stories: SCRUM-8, SCRUM-9 (test cases in qa-runs/SCRUM-8/analysis/<latest>/02-test-cases.md)
import type { APIRequestContext } from '@playwright/test';
import { endpoints } from '../../config/endpoints.config';
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { messages } from '../../config/messages.config';
import { data, futureEventDate, uniqueEventTitle } from '../../config/testData.config';
import { EventsPage } from '../../pages/EventsPage';
import { EventDetailsPage } from '../../pages/EventDetailsPage';
import { BookingsPage } from '../../pages/BookingsPage';
import { BookingDetailsPage } from '../../pages/BookingDetailsPage';

const { booking } = data;

// Events created by a test are deleted through the API afterwards; their bookings go with them (SCRUM-8 cleanup).
let createdIds: number[] = [];

test.afterEach(async ({ authApi }) => {
  for (const id of createdIds) await authApi.delete(endpoints.events.byId(id));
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

/** Precondition (TC-EVENTHUB-010, SCRUM-9): books `quantity` tickets with POST /bookings and returns the booking id. */
async function bookThroughApi(authApi: APIRequestContext, eventId: number, quantity: number): Promise<number> {
  const response = await authApi.post(endpoints.bookings.create, {
    data: { eventId, customerName: booking.customer.name, customerEmail: uniqueEmail(), customerPhone: booking.customer.phone, quantity },
  });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { data: { id: number } }).data.id;
}

/** A price as the app writes it, e.g. "$300". */
const money = (amount: number) => `$${amount}`;

test.describe('Bookings', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-01
    test('TC-EVENTHUB-001 Book Now opens the event page with the booking form', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const details = new EventDetailsPage(signedInPage);
      const { id, title } = await createEvent(authApi, booking.totalSeats);

      await test.step('1. Open Events (/events).', async () => {
        await events.goto();
      });

      await test.step('2. On the test event\'s card, click "Book Now".', async () => {
        await events.bookNow(title);
      });

      // Expected: that event's page (/events/{id}) opens with the booking form.
      await expect(signedInPage).toHaveURL(new RegExp(`/events/${id}$`));
      await expect(details.heading(title)).toBeVisible();
      await expect(details.bookTicketsHeading()).toBeVisible();
      await expect(details.fullNameInput()).toBeVisible();
      await expect(details.emailInput()).toBeVisible();
      await expect(details.phoneInput()).toBeVisible();
      await expect(details.confirmBookingButton()).toBeVisible();
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-02
    test('TC-EVENTHUB-002 Ticket stepper starts at 1', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Look at the quantity between - and +.', async () => {
        await details.ticketCount().waitFor();
      });

      // Expected: the - / + ticket stepper starts at 1.
      await expect(details.ticketCount()).toHaveText('1');
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-03
    test('TC-EVENTHUB-003 Stepper stops at (max 10) on a 20-seat event', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Click + until the quantity stops increasing.', async () => {
        await details.increaseToMax();
      });

      // Expected: the stepper stops at "(max N)", N = lower of 10 and the seats left; here N = 10.
      await expect(details.ticketCount()).toHaveText('10');
      await expect(details.message(messages.pageText.booking.maxTickets(10))).toBeVisible();
      await expect(details.plusButton()).toBeDisabled();
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-03
    test('TC-EVENTHUB-004 Stepper stops at (max 5) on a 5-seat event', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.fewSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Click + until the quantity stops increasing.', async () => {
        await details.increaseToMax();
      });

      // Expected: the stepper stops at "(max N)", N = lower of 10 and the seats left; here N = 5.
      await expect(details.ticketCount()).toHaveText('5');
      await expect(details.message(messages.pageText.booking.maxTickets(5))).toBeVisible();
      await expect(details.plusButton()).toBeDisabled();
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-04
    test('TC-EVENTHUB-005 Booking summary Total equals price x quantity', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Click + until the quantity is 3.', async () => {
        await details.setQuantity(booking.summaryQuantity);
      });

      await test.step('3. Read the Total in the booking summary.', async () => {
        // Expected: the Total equals price x quantity (the known price x 3).
        await expect(details.row('Total')).toContainText(money(booking.price * booking.summaryQuantity));
      });
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-06
    test('TC-EVENTHUB-007 Valid booking shows Booking Confirmed with the details', { tag: ['@ui', '@SCRUM-8', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Set the quantity to 2.', async () => {
        await details.setQuantity(booking.bookQuantity);
      });

      await test.step('3. Enter a valid name, email and 10-digit phone.', async () => {
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
      });

      await test.step('4. Click "Confirm Booking".', async () => {
        await details.confirmBooking();
      });

      // Expected: "Booking Confirmed!" is shown with a Booking Ref, the customer, the ticket count (2) and the total.
      // The Booking Ref format is not checked (open conflict in 01-requirements.md).
      await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      await expect(details.bookingRef()).toHaveText(/\S+/);
      await expect(details.row('Customer')).toContainText(booking.customer.name);
      await expect(details.row('Tickets')).toContainText(String(booking.bookQuantity));
      await expect(details.row('Total')).toContainText(money(booking.price * booking.bookQuantity));
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-07
    test('TC-EVENTHUB-008 My Bookings shows the same Booking Ref and total', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);
      const bookings = new BookingsPage(signedInPage);
      const total = money(booking.price * booking.bookQuantity);
      let bookingRef = '';

      await test.step('1. Make a valid booking as in TC-EVENTHUB-007 and note the Booking Ref and total.', async () => {
        await details.goto();
        await details.setQuantity(booking.bookQuantity);
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
        await expect(details.row('Total')).toContainText(total);
        bookingRef = ((await details.bookingRef().textContent()) ?? '').trim();
        expect(bookingRef).not.toBe('');
      });

      await test.step('2. Click "View My Bookings".', async () => {
        await details.viewMyBookings();
        await bookings.waitForReady();
      });

      // Expected: a booking card shows the same Booking Ref and total.
      await expect(bookings.cardRef(bookingRef)).toHaveText(bookingRef);
      await expect(bookings.card(bookingRef)).toContainText(total);
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-08
    test('TC-EVENTHUB-009 Available seats drop by the quantity booked', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Make a valid booking of 2 tickets as in TC-EVENTHUB-007.', async () => {
        await details.goto();
        await expect(details.seats()).toHaveText(messages.pageText.booking.seats(booking.totalSeats, booking.totalSeats));
        await details.setQuantity(booking.bookQuantity);
        await details.fillCustomer({ ...booking.customer, email: uniqueEmail() });
        await details.confirmBooking();
        await expect(details.confirmationHeading(messages.success.booking.confirmed)).toBeVisible();
      });

      await test.step('2. Go back to the event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('3. Read the available seats.', async () => {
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
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-05
    test('TC-EVENTHUB-006 Bad details show the three validation messages', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.totalSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Enter "A" in Full Name, "bad" in Email and "123" in Phone Number.', async () => {
        await details.fillCustomer(booking.badDetails);
      });

      await test.step('3. Click "Confirm Booking".', async () => {
        await details.confirmBooking();
      });

      // Expected: the three validation messages are shown.
      await expect(details.message(messages.validation.booking.nameTooShort)).toBeVisible();
      await expect(details.message(messages.validation.booking.invalidEmail)).toBeVisible();
      await expect(details.message(messages.validation.booking.invalidPhone)).toBeVisible();
    });

    // Jira: SCRUM-8 | Covers: REQ-EVENTHUB-09
    test('TC-EVENTHUB-010 Event with 0 seats left shows SOLD OUT and cannot be booked', { tag: ['@ui', '@SCRUM-8', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const { id } = await createEvent(authApi, booking.soldOutSeats);
      await bookThroughApi(authApi, id, booking.soldOutSeats);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open the test event\'s page (/events/{id}).', async () => {
        await details.goto();
      });

      await test.step('2. Try to book a ticket.', async () => {
        await details.plusButton().waitFor();
      });

      // Expected: "SOLD OUT" is shown and the event cannot be booked.
      await expect(details.message(messages.pageText.booking.soldOut)).toBeVisible();
      await expect(details.confirmBookingButton()).toHaveCount(0);
      await expect(details.plusButton()).toBeDisabled();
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
  });
});
