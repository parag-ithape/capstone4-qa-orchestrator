// Expected UI text, in one place. Copy each text exactly from qa-runs/<KEY>/analysis/<latest>/01-requirements.md
// and add the Jira key + REQ-ID it comes from. Never take a text from what the app shows.
// Grouped by kind (validation errors, success messages, other page text), then by page.
// Healing never changes this file (CLAUDE.md rule 7).

/** Validation and error messages. */
const validation = {
  register: {
    weakPassword: 'Password does not meet the requirements below', // SCRUM-6 REQ-EVENTHUB-03
    passwordMismatch: 'Passwords do not match', // SCRUM-6 REQ-EVENTHUB-04
  },
  login: {
    invalidEmail: 'Enter a valid email', // SCRUM-6 REQ-EVENTHUB-11
  },
  adminEvents: {
    titleRequired: 'Title is required', // SCRUM-7 REQ-EVENTHUB-02
    venueRequired: 'Venue is required', // SCRUM-7 REQ-EVENTHUB-02
    cityRequired: 'City is required', // SCRUM-7 REQ-EVENTHUB-02
    dateRequired: 'Event date is required', // SCRUM-7 REQ-EVENTHUB-02
    futureDate: 'Must be a future date', // SCRUM-7 REQ-EVENTHUB-03
  },
  booking: {
    nameTooShort: 'Name must be at least 2 chars', // SCRUM-8 REQ-SCRUM8-06
    invalidEmail: 'Enter a valid email', // SCRUM-8 REQ-SCRUM8-07
    invalidPhone: 'Enter a valid 10-digit phone', // SCRUM-8 REQ-SCRUM8-08
  },
  eventsApi: {
    validationFailed: 'Validation failed', // SCRUM-13 REQ-SCRUM-13-09
    notFound: (id: number) => `Event with id ${id} not found`, // SCRUM-13 REQ-SCRUM-13-10..12
  },
} as const;

/** Success messages (toasts close after 4.5 s, so assert right after the action). */
const success = {
  adminEvents: {
    created: 'Event created!', // SCRUM-7 REQ-EVENTHUB-04
    updated: 'Event updated!', // SCRUM-10 REQ-SCRUM10-02
    deleted: 'Event deleted', // SCRUM-10 REQ-SCRUM10-07
  },
  booking: {
    confirmed: 'Booking Confirmed!', // SCRUM-8 REQ-SCRUM8-09
    cancelled: 'Booking cancelled successfully', // SCRUM-9 REQ-SCRUM9-09
  },
  manageBookings: {
    cancelled: 'Booking cancelled', // SCRUM-11 REQ-SCRUM11-08
  },
} as const;

/** Other expected page text: headings, labels, empty states, counts. */
const pageText = {
  register: {
    heading: 'Create your account', // SCRUM-6 REQ-EVENTHUB-02
  },
  home: {
    hero: 'Discover & Book Amazing Events', // SCRUM-6 REQ-EVENTHUB-06
    featuredEvents: 'Featured Events', // SCRUM-6 REQ-EVENTHUB-06
  },
  adminEvents: {
    formHeading: '+ New Event', // SCRUM-7 REQ-EVENTHUB-01
    seatsFull: '20/20', // SCRUM-7 REQ-EVENTHUB-05
    deleteWarning: 'This action cannot be undone.', // SCRUM-10 REQ-SCRUM10-06
    readOnly: 'Read-only', // SCRUM-10 REQ-SCRUM10-11
  },
  events: {
    noEventsFound: 'No events found', // SCRUM-7 REQ-EVENTHUB-08, SCRUM-16 REQ-SCRUM-16-05
    heading: 'Upcoming Events', // SCRUM-16 REQ-SCRUM-16-02
  },
  eventDetails: {
    pricePerTicket: 'Price per ticket', // SCRUM-7 REQ-EVENTHUB-11
    seatsFull: '20 / 20 seats', // SCRUM-7 REQ-EVENTHUB-11
  },
  booking: {
    maxTickets: (n: number) => `(max ${n})`, // SCRUM-8 REQ-SCRUM8-03
    /** "$price x N tickets" in the booking summary. */
    summaryLine: (price: number, n: number) => `$${price} x ${n} tickets`, // SCRUM-8 REQ-SCRUM8-04
    soldOut: 'SOLD OUT', // SCRUM-8 REQ-SCRUM8-12
    /** Seats as the details page writes them, same format as eventDetails.seatsFull (SCRUM-7 REQ-EVENTHUB-11). */
    seats: (left: number, total: number) => `${left} / ${total} seats`, // SCRUM-8 REQ-SCRUM8-11
    cancelWarning: 'This action cannot be undone.', // SCRUM-9 REQ-SCRUM9-08
  },
  bookingDetails: {
    eventDetails: 'Event Details', // SCRUM-9 REQ-SCRUM9-03
    customerDetails: 'Customer Details', // SCRUM-9 REQ-SCRUM9-03
    paymentSummary: 'Payment Summary', // SCRUM-9 REQ-SCRUM9-03
    bookingInformation: 'Booking Information', // SCRUM-9 REQ-SCRUM9-03
    bookedOn: 'Booked on', // SCRUM-9 REQ-SCRUM9-03
    bookingId: 'Booking ID', // SCRUM-9 REQ-SCRUM9-03
    totalPaid: 'Total Paid', // SCRUM-9 REQ-SCRUM9-04
    refundChecking: 'Checking your refund eligibility...', // SCRUM-9 REQ-SCRUM9-05
    refundEligible: 'Eligible for refund. Single-ticket bookings qualify for a full refund.', // SCRUM-9 REQ-SCRUM9-06
    refundNotEligible: 'Not eligible for refund. Group bookings (3 tickets) are non-refundable.', // SCRUM-9 REQ-SCRUM9-07
    notFound: 'Booking not found', // SCRUM-9 REQ-SCRUM9-12
  },
  manageBookings: {
    /** "N total bookings" on Admin > Manage Bookings. */
    totalBookings: (n: number) => `${n} total bookings`, // SCRUM-11 REQ-SCRUM11-01, REQ-SCRUM11-09
    statusOptions: ['All Statuses', 'Confirmed', 'Cancelled'], // SCRUM-11 REQ-SCRUM11-03
    confirmed: 'Confirmed', // SCRUM-11 REQ-SCRUM11-03, REQ-SCRUM11-04
    cancelled: 'Cancelled', // SCRUM-11 REQ-SCRUM11-03, REQ-SCRUM11-05
    noBookingsFound: 'No bookings found', // SCRUM-11 REQ-SCRUM11-05
  },
  myBookings: {
    clearAllDialog: 'Clear all your bookings? This cannot be undone.', // SCRUM-11 REQ-SCRUM11-10
    noBookingsYet: 'No bookings yet', // SCRUM-11 REQ-SCRUM11-11
  },
} as const;

export const messages = { validation, success, pageText } as const;
