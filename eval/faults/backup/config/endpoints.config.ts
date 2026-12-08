// API endpoints, relative to env.apiBaseUrl. No leading slash: a leading slash would drop the /api prefix.
// From the EventHub Swagger docs as listed in qa-runs/_sources/eventhub/EventHub Requirements – EH-01 to EH-10.pdf.md (p.7–8).
export const endpoints = {
  auth: {
    register: 'auth/register',
    login: 'auth/login',
    me: 'auth/me',
  },
  events: {
    list: 'events',
    create: 'events',
    byId: (id: number) => `events/${id}`,
  },
  bookings: {
    list: 'bookings',
    create: 'bookings',
    /** DELETE clears all bookings of the account (not in Swagger). */
    clearAll: 'bookings',
    byId: (id: number) => `bookings/${id}`,
    byRef: (ref: string) => `bookings/ref/${ref}`,
  },
  health: 'health',
} as const;
