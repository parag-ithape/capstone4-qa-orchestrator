// Module: Events (/admin/events, /events, /events/{id})
// Stories: SCRUM-7, SCRUM-10, SCRUM-16 (test cases in qa-runs/<KEY>/analysis/<latest>/02-test-cases.md)
import type { APIRequestContext } from '@playwright/test';
import { endpoints } from '../../config/endpoints.config';
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { messages } from '../../config/messages.config';
import { data, futureEventDate, uniqueEventTitle } from '../../config/testData.config';
import { AdminEventsPage } from '../../pages/AdminEventsPage';
import { EventsPage } from '../../pages/EventsPage';
import { EventDetailsPage } from '../../pages/EventDetailsPage';
import { BookingsPage } from '../../pages/BookingsPage';

// Events created by a test are deleted through the API afterwards (SCRUM-7 REQ-EVENTHUB-12).
let createdIds: number[] = [];

// Cleanup only: a dropped connection here (seen on CI as ECONNRESET) must not fail a test whose checks passed.
test.afterEach(async ({ authApi }) => {
  for (const id of createdIds) {
    await authApi.delete(endpoints.events.byId(id)).catch((e: Error) => console.warn(`cleanup: DELETE event ${id} failed: ${e.message.split('\n')[0]}`));
  }
  createdIds = [];
});

/** Precondition for TC-EVENTHUB-005..010: an event (Workshop, Pune, future date, 20 seats) created with POST /events. */
async function createEvent(authApi: APIRequestContext, title: string, date: Date, venue: string = data.events.default.venue): Promise<number> {
  const { category, city, price, totalSeats } = data.events.default;
  const response = await authApi.post(endpoints.events.create, {
    data: { title, description: '', category, city, venue, price, totalSeats, eventDate: date.toISOString() },
  });
  expect(response.status()).toBe(201);
  const id = ((await response.json()) as { data: { id: number } }).data.id;
  createdIds.push(id);
  return id;
}

/** The date as the details page writes it, e.g. "Tuesday, 15 June". */
function detailsDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const dayMonth = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  return `${weekday}, ${dayMonth}`;
}

const { manageEvents } = data;

/** A price as the app writes it, e.g. "$150". */
const money = (amount: number) => `$${amount}`;

/** Creates a custom event (unique future-dated title, known price) with POST /events; deleted in afterEach. */
async function createManagedEvent(authApi: APIRequestContext, title: string): Promise<number> {
  const { category, city, venue } = data.events.default;
  const response = await authApi.post(endpoints.events.create, {
    data: { title, description: '', category, city, venue, price: manageEvents.price, totalSeats: manageEvents.totalSeats, eventDate: futureEventDate().date.toISOString() },
  });
  expect(response.status()).toBe(201);
  const id = ((await response.json()) as { data: { id: number } }).data.id;
  createdIds.push(id);
  return id;
}

/** Precondition TC-SCRUM10-001..010: a custom event with one booking, both created through the API. */
async function createEventWithBooking(authApi: APIRequestContext): Promise<{ id: number; title: string }> {
  const { title } = uniqueEventTitle(manageEvents.titlePrefix);
  const id = await createManagedEvent(authApi, title);
  const response = await authApi.post(endpoints.bookings.create, {
    data: { eventId: id, customerName: data.booking.customer.name, customerEmail: uniqueEmail(), customerPhone: data.booking.customer.phone, quantity: manageEvents.bookingQuantity },
  });
  expect(response.status()).toBe(201);
  return { id, title };
}

/** Precondition TC-SCRUM10-013, 014: exactly 6 custom events, created one after another (oldest = #1). */
async function createExactlySixCustomEvents(authApi: APIRequestContext): Promise<{ stamp: string; titles: string[] }> {
  const list = await authApi.get(endpoints.events.list, { params: { limit: 100 } });
  expect(list.status()).toBe(200);
  const existing = ((await list.json()) as { data: { id: number; isStatic: boolean }[] }).data;
  for (const event of existing.filter((e) => !e.isStatic)) await authApi.delete(endpoints.events.byId(event.id));
  const { title: base, stamp } = uniqueEventTitle(manageEvents.limitPrefix);
  const titles: string[] = [];
  for (let n = 1; n <= manageEvents.customEventLimit; n++) {
    titles.push(`${base} #${n}`);
    await createManagedEvent(authApi, `${base} #${n}`);
  }
  return { stamp, titles };
}

test.describe('Events', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-01
    test('TC-EVENTHUB-001 New Event form shows all fields', { tag: ['@ui', '@SCRUM-7'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);

      await test.step('1. Open Admin > Manage Events (/admin/events).', async () => {
        await admin.goto();
      });

      await test.step('2. Look at the "+ New Event" form.', async () => {
        await admin.form().waitFor();
      });

      // Expected: the "+ New Event" form shows Title, Description, Category, City, Venue, Event Date & Time,
      // Price ($), Total Seats and Image URL (optional).
      await expect(admin.formHeading(messages.pageText.adminEvents.formHeading)).toBeVisible();
      await expect(admin.titleInput()).toBeVisible();
      await expect(admin.descriptionInput()).toBeVisible();
      await expect(admin.categorySelect()).toBeVisible();
      await expect(admin.cityInput()).toBeVisible();
      await expect(admin.venueInput()).toBeVisible();
      await expect(admin.dateInput()).toBeVisible();
      await expect(admin.priceInput()).toBeVisible();
      await expect(admin.totalSeatsInput()).toBeVisible();
      await expect(admin.imageUrlInput()).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-04, REQ-EVENTHUB-05
    test('TC-EVENTHUB-004 Valid event is created and listed with seats 20/20', { tag: ['@ui', '@SCRUM-7', '@exclusive', '@smoke'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = uniqueEventTitle();

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Fill Title (unique), Category Workshop, City Pune, Venue, a future Event Date & Time, Price and Total Seats 20.', async () => {
        await admin.fill({ ...data.events.default, title, date: futureEventDate().input });
      });

      await test.step('3. Click "+ Add Event" and check the message right away (toasts close after 4.5 s).', async () => {
        createdIds.push(await admin.submitAndGetId());
        // Expected: "Event created!" is shown.
        await expect(admin.message(messages.success.adminEvents.created)).toBeVisible();
      });

      await test.step('4. Find the new event in the All Events table.', async () => {
        // Expected: the event appears in the All Events table with seats 20/20.
        await expect(admin.row(title)).toBeVisible();
        await expect(admin.seatsCell(title, messages.pageText.adminEvents.seatsFull)).toBeVisible();
      });
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-06
    test('TC-EVENTHUB-005 Search by part of the title shows only that event', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      await createEvent(authApi, title, futureEventDate().date);

      await test.step('1. Open /events.', async () => {
        await events.goto();
      });

      await test.step('2. Type part of the event\'s unique title into "Search events, venues…".', async () => {
        await events.search(stamp);
      });

      await test.step('3. Wait for the results to update (about 300 ms after typing stops).', async () => {
        await expect(signedInPage).toHaveURL(/search=/);
      });

      // Expected: only the created event is shown.
      await expect(events.cards()).toHaveCount(1);
      await expect(events.card(title)).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-07
    test('TC-EVENTHUB-006 Search plus Category Workshop and City Pune still shows the event', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      await createEvent(authApi, title, futureEventDate().date);

      await test.step('1. Open /events and type part of the unique title into "Search events, venues…".', async () => {
        await events.goto();
        await events.search(stamp);
        await expect(signedInPage).toHaveURL(/search=/);
      });

      await test.step('2. Select Category Workshop and wait for the URL to update.', async () => {
        await events.selectCategory(data.events.default.category);
        await expect(signedInPage).toHaveURL(/category=Workshop/);
      });

      await test.step('3. Select City Pune and wait for the URL to update.', async () => {
        await events.selectCity(data.events.default.city);
        await expect(signedInPage).toHaveURL(/city=Pune/);
      });

      // Expected: the created event is still shown.
      await expect(events.card(title)).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-09
    test('TC-EVENTHUB-008 Filters are kept in the URL and survive a reload', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      await createEvent(authApi, title, futureEventDate().date);

      await test.step('1. Open /events and type part of the unique title into "Search events, venues…".', async () => {
        await events.goto();
        await events.search(stamp);
        await expect(signedInPage).toHaveURL(/search=/);
      });

      await test.step('2. Select Category Workshop and wait for the URL to update, then select City Pune and wait for the URL to update.', async () => {
        await events.selectCategory(data.events.default.category);
        await expect(signedInPage).toHaveURL(/category=Workshop/);
        await events.selectCity(data.events.default.city);
        await expect(signedInPage).toHaveURL(/city=Pune/);
      });

      await test.step('3. Check the URL.', async () => {
        // Expected: the URL contains search, category and city.
        await expect(signedInPage).toHaveURL(new RegExp(`search=${stamp}`));
        await expect(signedInPage).toHaveURL(/category=Workshop/);
        await expect(signedInPage).toHaveURL(/city=Pune/);
      });

      await test.step('4. Reload the page.', async () => {
        await signedInPage.reload();
        await events.waitForReady();
      });

      // Expected: after the reload the same results are shown (the created event).
      await expect(events.cards()).toHaveCount(1);
      await expect(events.card(title)).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-10
    test('TC-EVENTHUB-009 "Clear filters" brings back the full list', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      await createEvent(authApi, title, futureEventDate().date);
      let fullCount = 0;

      await test.step('1. Open /events and note the full list.', async () => {
        await events.goto();
        await expect(events.card(title)).toBeVisible();
        fullCount = await events.cards().count();
      });

      await test.step('2. Type part of the unique title into "Search events, venues…" so only the created event is shown.', async () => {
        await events.search(stamp);
        await expect(events.cards()).toHaveCount(1);
      });

      await test.step('3. Click "Clear filters".', async () => {
        await events.clearFilters();
      });

      // Expected: the full list is shown again.
      await expect(events.cards()).toHaveCount(fullCount);
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-11
    test('TC-EVENTHUB-010 Event details match the created event', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const details = new EventDetailsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      const { date } = futureEventDate();
      await createEvent(authApi, title, date);

      await test.step('1. Open /events and search for the created event.', async () => {
        await events.goto();
        await events.search(stamp);
        await expect(events.cards()).toHaveCount(1);
      });

      await test.step('2. Open the event (/events/{id}).', async () => {
        await events.openEvent(title);
        await expect(signedInPage).toHaveURL(/\/events\/\d+$/);
      });

      // Expected: the same title, venue, city and date are shown; "Price per ticket" and "20 / 20 seats" are shown.
      await expect(details.heading(title)).toBeVisible();
      await expect(details.value(data.events.default.venue)).toBeVisible();
      await expect(details.value(data.events.default.city)).toBeVisible();
      await expect(details.value(detailsDate(date))).toBeVisible();
      await expect(details.message(messages.pageText.eventDetails.pricePerTicket)).toBeVisible();
      await expect(details.message(messages.pageText.eventDetails.seatsFull)).toBeVisible();
    });
    // ---------- SCRUM-10: edit, delete and replace custom events ----------

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-01
    test('TC-SCRUM10-001 Edit loads the custom event into the event form', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open Manage Events (/admin/events).', async () => {
        await admin.goto();
      });

      await test.step('2. In the All Events table, find the row (event-table-row) with the unique title.', async () => {
        await expect(admin.row(title)).toBeVisible();
      });

      await test.step('3. Click "Edit" (edit-event-btn) on that row.', async () => {
        await admin.startEdit(title);
      });

      // Expected: the event form is loaded with the selected event; the title field shows the unique title.
      await expect(admin.form()).toBeVisible();
      await expect(admin.titleInput()).toHaveValue(title);
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-02
    test('TC-SCRUM10-002 Saving a changed price shows "Event updated!"', { tag: ['@ui', '@SCRUM-10', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Edit" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startEdit(title);
      });

      await test.step('2. Change the price to a new value (keep the future date).', async () => {
        await admin.setPrice(manageEvents.newPrice);
      });

      await test.step('3. Save the form.', async () => {
        await admin.saveEdit();
      });

      await test.step('4. Read the toast right after saving (toasts close after 4.5 s).', async () => {
        // Expected: "Event updated!" is shown.
        await expect(admin.message(messages.success.adminEvents.updated)).toBeVisible();
      });
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-03
    test('TC-SCRUM10-003 New price shows in the All Events table', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Edit" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startEdit(title);
      });

      await test.step('2. Change the price to a new value (keep the future date) and save.', async () => {
        await admin.setPrice(manageEvents.newPrice);
        await admin.saveEdit();
      });

      await test.step('3. Find the unique-title row in the All Events table.', async () => {
        // Expected: the row shows the new price.
        await expect(admin.priceCell(title, money(manageEvents.newPrice))).toBeVisible();
      });
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-04
    test('TC-SCRUM10-004 New price shows on the event page (/events/{id})', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { id, title } = await createEventWithBooking(authApi);
      const details = new EventDetailsPage(signedInPage, id);

      await test.step('1. Open /admin/events and click "Edit" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startEdit(title);
      });

      await test.step('2. Change the price to a new value (keep the future date) and save.', async () => {
        await admin.setPrice(manageEvents.newPrice);
        await admin.saveEdit();
        await admin.priceCell(title, money(manageEvents.newPrice)).waitFor();
      });

      await test.step('3. Open the event page /events/{id}.', async () => {
        await details.goto();
      });

      // Expected: the event page shows the new price.
      await expect(details.heading(title)).toBeVisible();
      await expect(details.paragraph(money(manageEvents.newPrice))).toBeVisible();
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-05
    test('TC-SCRUM10-005 "Cancel edit" leaves the event unchanged', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Edit" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startEdit(title);
      });

      await test.step('2. Change the price in the form without saving.', async () => {
        await admin.setPrice(manageEvents.newPrice);
      });

      await test.step('3. Click "Cancel edit".', async () => {
        await admin.cancelEdit();
      });

      await test.step('4. Find the unique-title row in the All Events table.', async () => {
        // Expected: the event is unchanged: the row still shows the original title and price.
        await expect(admin.row(title)).toBeVisible();
        await expect(admin.priceCell(title, money(manageEvents.price))).toBeVisible();
      });
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-06
    test('TC-SCRUM10-006 Delete asks for confirmation with "This action cannot be undone."', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Click "Delete" (delete-event-btn) on the unique-title row.', async () => {
        await admin.startDelete(title);
      });

      // Expected: a confirmation is shown with "This action cannot be undone."
      await expect(admin.deleteDialog()).toBeVisible();
      await expect(admin.deleteDialogText(messages.pageText.adminEvents.deleteWarning)).toBeVisible();
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-07
    test('TC-SCRUM10-007 Confirming the delete shows "Event deleted"', { tag: ['@ui', '@SCRUM-10', '@exclusive', '@smoke'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Delete" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startDelete(title);
      });

      await test.step('2. Confirm the delete.', async () => {
        await admin.confirmDelete();
      });

      await test.step('3. Read the toast right after confirming (toasts close after 4.5 s).', async () => {
        // Expected: "Event deleted" is shown.
        await expect(admin.message(messages.success.adminEvents.deleted)).toBeVisible();
      });
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-08
    test('TC-SCRUM10-008 Deleted event is gone from the All Events table', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Delete" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startDelete(title);
      });

      await test.step('2. Confirm the delete.', async () => {
        await admin.confirmDelete();
      });

      await test.step('3. Look for the unique title in the All Events table.', async () => {
        // Expected: the event is no longer in the All Events table.
        await expect(admin.row(title)).toHaveCount(0);
      });
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-09
    test('TC-SCRUM10-009 Deleted event is gone from Events (/events)', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const events = new EventsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open /admin/events and click "Delete" on the unique-title row.', async () => {
        await admin.goto();
        await admin.startDelete(title);
      });

      await test.step('2. Confirm the delete.', async () => {
        await admin.confirmDelete();
        await expect(admin.row(title)).toHaveCount(0);
      });

      await test.step('3. Open Events (/events) and search for the unique title.', async () => {
        await events.goto();
        await events.search(title);
        await expect(signedInPage).toHaveURL(/search=/);
      });

      // Expected: the event is no longer listed on Events (/events).
      await expect(events.noEventsFound(messages.pageText.events.noEventsFound)).toBeVisible();
      await expect(events.card(title)).toHaveCount(0);
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-10
    test('TC-SCRUM10-010 Deleted event\'s booking is gone from My Bookings', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const bookings = new BookingsPage(signedInPage);
      const { title } = await createEventWithBooking(authApi);

      await test.step('1. Open My Bookings (/bookings) and note that the booking for the unique-title event is listed.', async () => {
        await bookings.goto();
        await expect(bookings.bookingCard(title, manageEvents.bookingQuantity)).toBeVisible();
      });

      await test.step('2. Open /admin/events, click "Delete" on the unique-title row and confirm.', async () => {
        await admin.goto();
        await admin.startDelete(title);
        await admin.confirmDelete();
        await expect(admin.row(title)).toHaveCount(0);
      });

      await test.step('3. Open My Bookings (/bookings) again.', async () => {
        await bookings.goto();
      });

      // Expected: the deleted event's booking is no longer listed in My Bookings.
      await expect(bookings.heading()).toBeVisible();
      await expect(bookings.bookingCard(title, manageEvents.bookingQuantity)).toHaveCount(0);
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-13
    test('TC-SCRUM10-013 Adding a 7th custom event succeeds and the newest 6 remain', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { stamp, titles } = await createExactlySixCustomEvents(authApi);
      const seventh = `${manageEvents.limitPrefix} ${stamp} #7`;

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Fill the event form with a 7th event (unique title, future date) and click add (add-event-btn).', async () => {
        await admin.fill({ ...data.events.default, title: seventh, date: futureEventDate().input });
        createdIds.push(await admin.submitAndGetId());
      });

      await test.step('3. Look at the custom events in the All Events table.', async () => {
        // Expected: the 7th event is added.
        await expect(admin.row(seventh)).toBeVisible();
        // Expected: the newest 6 custom events remain: the 7th plus the 5 newest of the earlier ones.
        for (const title of titles.slice(1)) await expect(admin.row(title)).toBeVisible();
        await expect(admin.row(stamp)).toHaveCount(manageEvents.customEventLimit);
      });
    });

    // Jira: SCRUM-16 | Covers: REQ-SCRUM-16-01
    test('TC-SCRUM-16-001 Events list shows title, city, date and price for each event', { tag: ['@ui', '@SCRUM-16', '@smoke'] }, async ({ signedInPage }) => {
      const events = new EventsPage(signedInPage);

      await test.step('1. Open /events.', async () => {
        await events.goto();
        // Expected: the page lists upcoming events.
        await expect(events.cards()).not.toHaveCount(0);
      });

      await test.step('2. Look at every event card.', async () => {
        // Expected: each event card shows its title, city, date and price.
        for (const card of await events.cards().all()) {
          await expect(events.cardTitle(card)).not.toBeEmpty();
          await expect(events.cardLocation(card)).toBeVisible();
          await expect(events.cardDate(card)).toBeVisible();
          await expect(events.cardPrice(card)).toBeVisible();
        }
      });
    });

    // Jira: SCRUM-16 | Covers: REQ-SCRUM-16-02
    test('TC-SCRUM-16-002 Events page title and page size', { tag: ['@ui', '@SCRUM-16'] }, async ({ signedInPage }) => {
      const events = new EventsPage(signedInPage);

      await test.step('1. Open /events.', async () => {
        await events.goto();
        // Expected: the page is titled "Upcoming Events".
        await expect(events.heading(messages.pageText.events.heading)).toBeVisible();
      });

      await test.step('2. Count the event cards on the first page.', async () => {
        await expect(events.cards()).not.toHaveCount(0);
        // Expected: no more than 12 event cards are shown on the page.
        expect(await events.cards().count()).toBeLessThanOrEqual(data.eventsPage.pageSize);
      });
    });

    // Jira: SCRUM-16 | Covers: REQ-SCRUM-16-03
    test('TC-SCRUM-16-004 Search by a keyword that is only in an event venue', { tag: ['@ui', '@SCRUM-16', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle(data.eventsPage.titlePrefix);
      const venue = `${data.eventsPage.venuePrefix}${stamp}`;
      await createEvent(authApi, title, futureEventDate().date, venue);

      await test.step('1. Open /events.', async () => {
        await events.goto();
      });

      await test.step('2. Type the venue keyword into the search box "Search events, venues…".', async () => {
        await events.search(venue);
        await expect(signedInPage).toHaveURL(/search=/);
      });

      // Expected: only events whose title or venue matches the keyword are shown (the keyword is in no other title or venue).
      await expect(events.cards()).toHaveCount(1);
      // Expected: the created event is shown.
      await expect(events.card(title)).toBeVisible();
    });
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-16 | Covers: REQ-SCRUM-16-05
    test('TC-SCRUM-16-006 No-match search shows the empty state', { tag: ['@ui', '@SCRUM-16'] }, async ({ signedInPage }) => {
      const events = new EventsPage(signedInPage);

      await test.step('1. Open /events.', async () => {
        await events.goto();
      });

      await test.step('2. Type a made-up keyword that matches nothing into the search box.', async () => {
        await events.search(data.eventsPage.noMatchKeyword);
      });

      // Expected: the empty state "No events found" is shown.
      await expect(events.noEventsFound(messages.pageText.events.noEventsFound)).toBeVisible();
      await expect(events.cards()).toHaveCount(0);
      // Expected: no error is shown.
      await expect(events.errorAlerts()).toHaveCount(0);
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-02
    test('TC-EVENTHUB-002 Empty form shows the required-field messages', { tag: ['@ui', '@SCRUM-7'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Leave all fields empty and click "+ Add Event".', async () => {
        await admin.submit();
      });

      // Expected: "Title is required", "Venue is required", "City is required" and "Event date is required" are shown.
      await expect(admin.message(messages.validation.adminEvents.titleRequired)).toBeVisible();
      await expect(admin.message(messages.validation.adminEvents.venueRequired)).toBeVisible();
      await expect(admin.message(messages.validation.adminEvents.cityRequired)).toBeVisible();
      await expect(admin.message(messages.validation.adminEvents.dateRequired)).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-03
    test('TC-EVENTHUB-003 Past date shows "Must be a future date"', { tag: ['@ui', '@SCRUM-7'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { title } = uniqueEventTitle();

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Fill Title (unique, with a timestamp), Category Workshop, City Pune, Venue and Total Seats 20.', async () => {
        await admin.fill({ ...data.events.default, title, date: data.events.pastDate });
      });

      await test.step('3. Enter a past date in Event Date & Time.', async () => {
        await expect(admin.dateInput()).toHaveValue(data.events.pastDate);
      });

      await test.step('4. Click "+ Add Event".', async () => {
        await admin.submit();
      });

      // Expected: "Must be a future date" is shown.
      await expect(admin.message(messages.validation.adminEvents.futureDate)).toBeVisible();
    });

    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-08
    test('TC-EVENTHUB-007 Non-matching filters show "No events found"', { tag: ['@ui', '@SCRUM-7', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const events = new EventsPage(signedInPage);
      const { title, stamp } = uniqueEventTitle();
      await createEvent(authApi, title, futureEventDate().date);

      await test.step('1. Open /events and type part of the unique title into "Search events, venues…".', async () => {
        await events.goto();
        await events.search(stamp);
        await expect(signedInPage).toHaveURL(/search=/);
      });

      await test.step('2. Select a city that doesn\'t match the event (for example Mumbai) and wait for the URL to update.', async () => {
        await events.selectCity(data.events.nonMatchingCity);
        await expect(signedInPage).toHaveURL(/city=Mumbai/);
      });

      // Expected: "No events found" is shown.
      await expect(events.noEventsFound(messages.pageText.events.noEventsFound)).toBeVisible();
    });
    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-11
    test('TC-SCRUM10-011 Featured events show "Read-only"', { tag: ['@ui', '@SCRUM-10'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Find a featured event\'s row in the All Events table.', async () => {
        await expect(admin.featuredRows().first()).toBeVisible();
      });

      // Expected: the featured event's row shows "Read-only".
      await expect(admin.cell(admin.featuredRows().first(), messages.pageText.adminEvents.readOnly)).toBeVisible();
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-12
    test('TC-SCRUM10-012 Featured events have no Edit or Delete buttons', { tag: ['@ui', '@SCRUM-10'] }, async ({ signedInPage }) => {
      const admin = new AdminEventsPage(signedInPage);

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
      });

      await test.step('2. Find a featured event\'s row in the All Events table.', async () => {
        await expect(admin.featuredRows().first()).toBeVisible();
      });

      // Expected: the featured event's row has no Edit button and no Delete button.
      const featured = admin.featuredRows().first();
      await expect(admin.rowButton(featured, 'Edit')).toHaveCount(0);
      await expect(admin.rowButton(featured, 'Delete')).toHaveCount(0);
    });

    // Jira: SCRUM-10 | Covers: REQ-SCRUM10-14
    test('TC-SCRUM10-014 The oldest custom event is gone after adding a 7th', { tag: ['@ui', '@SCRUM-10', '@exclusive'] }, async ({ signedInPage, authApi }) => {
      const admin = new AdminEventsPage(signedInPage);
      const { stamp, titles } = await createExactlySixCustomEvents(authApi);
      const seventh = `${manageEvents.limitPrefix} ${stamp} #7`;

      await test.step('1. Open /admin/events.', async () => {
        await admin.goto();
        await expect(admin.row(titles[0])).toBeVisible();
      });

      await test.step('2. Fill the event form with a 7th event (unique title, future date) and click add (add-event-btn).', async () => {
        await admin.fill({ ...data.events.default, title: seventh, date: futureEventDate().input });
        createdIds.push(await admin.submitAndGetId());
        await expect(admin.row(seventh)).toBeVisible();
      });

      await test.step('3. Look for the oldest custom event\'s title in the All Events table.', async () => {
        // Expected: the oldest custom event is gone.
        await expect(admin.row(titles[0])).toHaveCount(0);
      });
    });
  });
});
