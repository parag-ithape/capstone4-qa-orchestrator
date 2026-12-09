// Test input data (config/testData.config.ts), in one place. Values come from qa-runs/<KEY>/analysis/<latest>/02-test-cases.md.
// Never put the .env test account here; use the `user` fixture.

/** A new email for each call, for tests that register an account (format from SCRUM-6 preconditions). */
export function uniqueEmail(): string {
  return `qa+${Date.now()}${Math.floor(Math.random() * 1000)}@test.com`;
}

/** A unique event title per call (SCRUM-7: unique titles so search never matches leftovers). */
export function uniqueEventTitle(prefix = 'QA EH02'): { title: string; stamp: string } {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  return { title: `${prefix} ${stamp}`, stamp };
}

/** A date one year ahead at 10:00, as a datetime-local value (`YYYY-MM-DDTHH:mm`) and as a Date. */
export function futureEventDate(): { input: string; date: Date } {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const input = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T10:00`;
  return { input, date: new Date(`${input}:00`) };
}

export const data = {
  events: {
    // SCRUM-7 TC-EVENTHUB-003..010: Workshop, Pune, 20 seats
    default: { category: 'Workshop', city: 'Pune', venue: 'QA Hall', price: 100, totalSeats: 20 },
    pastDate: '2020-01-15T10:00', // TC-EVENTHUB-003
    nonMatchingCity: 'Mumbai', // TC-EVENTHUB-007
  },
  booking: {
    // SCRUM-8 preconditions: custom events created through the API with a known price
    titlePrefix: 'QA EH03',
    price: 100,
    totalSeats: 20, // TC-SCRUM8-001..003, 005..012
    fewSeats: 5, // TC-SCRUM8-004 (fewer than 10 seats left)
    soldOutSeats: 1, // TC-SCRUM8-013 (that seat is booked through the API)
    summaryQuantity: 3, // TC-SCRUM8-005, 006
    bookQuantity: 2, // TC-SCRUM8-010..012
    customer: { name: 'Qa Tester', phone: '9876543210' }, // TC-SCRUM8-007..012 (email from uniqueEmail())
    badDetails: { name: 'A', email: 'abc', phone: '12345' }, // TC-SCRUM8-007 (name), 008 (email), 009 (phone)
    // SCRUM-9 preconditions: a 1-ticket and a 3-ticket booking made through the API on a 20-seat event
    singleQuantity: 1, // TC-SCRUM9-001..006
    groupQuantity: 3, // TC-SCRUM9-001, 004, 007..013
  },
  manageEvents: {
    // SCRUM-10 preconditions: a custom event with a unique future-dated title, a known price and one booking (API)
    titlePrefix: 'QA EH05',
    price: 100, // TC-SCRUM10-002..005 (known price)
    newPrice: 150, // TC-SCRUM10-002..005 (changed price)
    totalSeats: 20,
    bookingQuantity: 1, // TC-SCRUM10-010 (one booking)
    // TC-SCRUM10-013, 014: exactly 6 custom events, then a 7th through the form
    limitPrefix: 'QA EH05 LIMIT',
    customEventLimit: 6,
  },
  manageBookings: {
    // SCRUM-11 preconditions: a custom event (unique future-dated title) with three bookings made through the API
    titlePrefix: 'QA EH06',
    price: 100,
    totalSeats: 20,
    quantities: [1, 2, 3], // TC-SCRUM11-001..011 (three bookings; totals $100, $200, $300 tell the rows apart)
    bookingLimit: 9, // TC-SCRUM11-012, 013 (exactly 9 bookings, then a 10th)
    limitQuantity: 1, // TC-SCRUM11-012, 013 (quantity 1-10 per booking)
  },
  register: {
    validPassword: 'Test@12345', // SCRUM-6 test data
    weakPassword: 'abc', // TC-EVENTHUB-003
    otherPassword: 'Test@99999', // TC-EVENTHUB-004
  },
  login: {
    wrongPassword: 'Wrong@12345', // TC-EVENTHUB-010
    badEmail: 'not-an-email', // TC-EVENTHUB-011
  },
  authApi: {
    // SCRUM-12 (Auth API). Valid password reuses data.register.validPassword.
    badEmail: 'not-an-email', // TC-SCRUM-12-003 (email without @)
    shortPassword: 'Ab@1x', // TC-SCRUM-12-004 (5 characters, API minimum is 6)
    badToken: 'bad', // TC-SCRUM-12-010, 012, 014 (`Authorization: Bearer bad`)
    maxResponseMs: 2000, // TC-SCRUM-12-015 (REQ-SCRUM-12-12: within 2 seconds)
  },
  eventsPage: {
    // SCRUM-16 (browse and search events)
    pageSize: 12, // TC-SCRUM-16-002 (at most 12 cards per page)
    titlePrefix: 'QA EH16', // TC-SCRUM-16-004 (unique made-up title)
    venuePrefix: 'QA16Arena', // TC-SCRUM-16-004 (unique venue keyword, in no title)
    noMatchKeyword: 'zzqq-no-such-event-98765', // TC-SCRUM-16-006
    limits: [2, 1], // TC-SCRUM-16-011 (GET /events?limit=2, then limit=1)
  },
  eventsApi: {
    // SCRUM-13 (Events API). Title from uniqueEventTitle(), eventDate from futureEventDate().
    default: { category: 'Conference', venue: 'QA Hall', city: 'Mumbai', price: 500, totalSeats: 20 }, // TC-SCRUM-13-001..008, 013, 014
    newPrice: 750, // TC-SCRUM-13-008, 014
    requiredFields: ['title', 'category', 'venue', 'city', 'eventDate', 'price', 'totalSeats'], // TC-SCRUM-13-009
    unknownId: 99999999, // TC-SCRUM-13-010..012
    maxResponseMs: 2000, // TC-SCRUM-13-014 (REQ-SCRUM-13-14: within 2 seconds)
  },
} as const;
