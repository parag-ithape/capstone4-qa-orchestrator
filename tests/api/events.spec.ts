// Module: Events API (/events)
// Stories: SCRUM-7, SCRUM-12, SCRUM-13, SCRUM-16 (test cases in qa-runs/<JIRA-KEY>/analysis/<latest>/02-test-cases.md)
import type { APIRequestContext } from '@playwright/test';
import { endpoints } from '../../config/endpoints.config';
import { messages } from '../../config/messages.config';
import { test, expect } from '../../support/fixtures';
import { data, futureEventDate, uniqueEventTitle } from '../../config/testData.config';

// SCRUM-13: a full valid event body (all required fields) with a unique title.
type EventBody = { title: string; description: string; category: string; venue: string; city: string; eventDate: string; price: number; totalSeats: number };
type Event = Omit<EventBody, 'price'> & { id: number; price: string; availableSeats: number; isStatic: boolean };
const eventBody = (): EventBody => ({
  title: uniqueEventTitle('QA EH08').title,
  description: '',
  ...data.eventsApi.default,
  eventDate: futureEventDate().date.toISOString(),
});
const SCRUM13 = ['@api', '@SCRUM-13'];

// Events created by SCRUM-13 tests; deleted after each test (cleanup: delete any event the test created).
const created: number[] = [];
async function createEvent(authApi: APIRequestContext, body: EventBody = eventBody()) {
  const response = await authApi.post(endpoints.events.create, { data: body });
  const json = (await response.json()) as { data?: Event };
  created.push(...(json.data?.id ? [json.data.id] : []));
  return { response, event: json.data as Event, body };
}

test.describe('Events API', () => {
  test.afterEach(async ({ authApi }) => {
    for (const id of created.splice(0)) await authApi.delete(endpoints.events.byId(id));
  });

  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-7 | Covers: REQ-EVENTHUB-12
    test('TC-EVENTHUB-011 Cleanup deletes the created event through the API', { tag: ['@api', '@SCRUM-7'] }, async ({ authApi }) => {
      const { title } = uniqueEventTitle();
      const { category, city, venue, price, totalSeats } = data.events.default;
      let id = 0;

      await test.step('Precondition: create an event (Workshop, Pune, future date, 20 seats) with POST /events.', async () => {
        const created = await authApi.post(endpoints.events.create, {
          data: { title, description: '', category, city, venue, price, totalSeats, eventDate: futureEventDate().date.toISOString() },
        });
        expect(created.status()).toBe(201);
        id = ((await created.json()) as { data: { id: number } }).data.id;
      });

      await test.step('1. Send DELETE /events/{id} for the created event with the test account\'s token.', async () => {
        const response = await authApi.delete(endpoints.events.byId(id));
        // Expected: DELETE /events/{id} returns 200.
        expect(response.status()).toBe(200);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-01
    test('TC-SCRUM-13-001 Create an event returns 201 and availableSeats equals totalSeats', { tag: SCRUM13 }, async ({ authApi }) => {
      await test.step('1. Send POST /events with all required fields (title, category, venue, city, eventDate, price, totalSeats).', async () => {
        const { response, event } = await createEvent(authApi);
        // Expected: POST /events returns 201.
        expect(response.status()).toBe(201);
        // Expected: availableSeats equals totalSeats.
        expect(event.availableSeats).toBe(event.totalSeats);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-02
    test('TC-SCRUM-13-002 Get an event by id returns 200 with all event fields and isStatic=false', { tag: SCRUM13 }, async ({ authApi }) => {
      let id = 0;
      await test.step('1. Send POST /events with all required fields.', async () => {
        const { response, event } = await createEvent(authApi);
        expect(response.status()).toBe(201);
        id = event.id;
      });

      await test.step('2. Send GET /events/{id} with the returned id.', async () => {
        const response = await authApi.get(endpoints.events.byId(id));
        // Expected: GET /events/{id} returns 200.
        expect(response.status()).toBe(200);
        const event = ((await response.json()) as { data: Event }).data;
        // Expected: The body has id, title, category, venue, city, eventDate, price, totalSeats and availableSeats.
        for (const field of ['id', 'title', 'category', 'venue', 'city', 'eventDate', 'price', 'totalSeats', 'availableSeats']) {
          expect(event, `field ${field}`).toHaveProperty(field);
        }
        expect(event.id).toBe(id);
        // Expected: isStatic is false.
        expect(event.isStatic).toBe(false);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-03
    test('TC-SCRUM-13-003 Price returned by GET matches the price sent', { tag: SCRUM13 }, async ({ authApi }) => {
      let id = 0;
      await test.step('1. Send POST /events with price 500.', async () => {
        const { response, event } = await createEvent(authApi);
        expect(response.status()).toBe(201);
        id = event.id;
      });

      let price = '';
      await test.step('2. Send GET /events/{id}.', async () => {
        const response = await authApi.get(endpoints.events.byId(id));
        expect(response.status()).toBe(200);
        price = ((await response.json()) as { data: Event }).data.price;
      });

      await test.step('3. Compare the price as a number (the API returns it as a string).', async () => {
        // Expected: The price returned by GET /events/{id} matches the value sent (500).
        expect(Number(price)).toBe(data.eventsApi.default.price);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-04
    test('TC-SCRUM-13-004 Search by title returns the created event', { tag: SCRUM13 }, async ({ authApi }) => {
      let event = {} as Event;
      await test.step('1. Send POST /events with the unique title.', async () => {
        const result = await createEvent(authApi);
        expect(result.response.status()).toBe(201);
        event = result.event;
      });

      await test.step('2. Send GET /events?search=<title>.', async () => {
        const response = await authApi.get(endpoints.events.list, { params: { search: event.title } });
        expect(response.status()).toBe(200);
        const events = ((await response.json()) as { data: Event[] }).data;
        // Expected: The response includes the created event (matched by id and title).
        expect(events).toContainEqual(expect.objectContaining({ id: event.id, title: event.title }));
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-05
    test('TC-SCRUM-13-005 Category filter returns only events of that category', { tag: SCRUM13 }, async ({ authApi }) => {
      const { category } = data.eventsApi.default;
      await test.step('1. Send POST /events with category Conference.', async () => {
        const { response } = await createEvent(authApi);
        expect(response.status()).toBe(201);
      });

      await test.step('2. Send GET /events?category=Conference.', async () => {
        const response = await authApi.get(endpoints.events.list, { params: { category } });
        expect(response.status()).toBe(200);
        const events = ((await response.json()) as { data: Event[] }).data;
        expect(events.length).toBeGreaterThan(0);
        // Expected: Every returned event has category Conference.
        expect(events.map((e) => e.category)).toEqual(events.map(() => category));
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-06
    test('TC-SCRUM-13-006 City filter returns only events in that city', { tag: SCRUM13 }, async ({ authApi }) => {
      const { city } = data.eventsApi.default;
      await test.step('1. Send POST /events with city Mumbai.', async () => {
        const { response } = await createEvent(authApi);
        expect(response.status()).toBe(201);
      });

      await test.step('2. Send GET /events?city=Mumbai.', async () => {
        const response = await authApi.get(endpoints.events.list, { params: { city } });
        expect(response.status()).toBe(200);
        const events = ((await response.json()) as { data: Event[] }).data;
        expect(events.length).toBeGreaterThan(0);
        // Expected: Every returned event has city Mumbai.
        expect(events.map((e) => e.city)).toEqual(events.map(() => city));
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-07
    test('TC-SCRUM-13-007 List response has pagination with total, page, limit and totalPages', { tag: SCRUM13 }, async ({ authApi }) => {
      await test.step('1. Send GET /events.', async () => {
        const response = await authApi.get(endpoints.events.list);
        expect(response.status()).toBe(200);
        const { pagination } = (await response.json()) as { pagination: Record<string, number> };
        // Expected: The response has pagination with total, page, limit and totalPages.
        for (const field of ['total', 'page', 'limit', 'totalPages']) {
          expect(pagination, `pagination.${field}`).toHaveProperty(field);
        }
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-08
    test('TC-SCRUM-13-008 Update the price with PUT and GET shows the new price', { tag: [...SCRUM13, '@smoke'] }, async ({ authApi }) => {
      let id = 0;
      let body = eventBody();
      await test.step('1. Send POST /events with price 500.', async () => {
        const result = await createEvent(authApi, body);
        expect(result.response.status()).toBe(201);
        id = result.event.id;
      });

      await test.step('2. Send PUT /events/{id} with the full event body (title, category, venue, city, eventDate, price, totalSeats) and the price changed to 750.', async () => {
        body = { ...body, price: data.eventsApi.newPrice };
        const response = await authApi.put(endpoints.events.byId(id), { data: body });
        // Expected: PUT /events/{id} returns 200.
        expect(response.status()).toBe(200);
      });

      await test.step('3. Send GET /events/{id}.', async () => {
        const response = await authApi.get(endpoints.events.byId(id));
        expect(response.status()).toBe(200);
        // Expected: GET /events/{id} shows the new price (750).
        expect(Number(((await response.json()) as { data: Event }).data.price)).toBe(data.eventsApi.newPrice);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-13
    test('TC-SCRUM-13-013 Delete an event returns 200 and GET then returns 404', { tag: [...SCRUM13, '@smoke'] }, async ({ authApi }) => {
      let id = 0;
      await test.step('1. Send POST /events with all required fields.', async () => {
        const { response, event } = await createEvent(authApi);
        expect(response.status()).toBe(201);
        id = event.id;
      });

      await test.step('2. Send DELETE /events/{id}.', async () => {
        const response = await authApi.delete(endpoints.events.byId(id));
        // Expected: DELETE /events/{id} returns 200.
        expect(response.status()).toBe(200);
      });

      await test.step('3. Send GET /events/{id}.', async () => {
        const response = await authApi.get(endpoints.events.byId(id));
        // Expected: The following GET /events/{id} returns 404.
        expect(response.status()).toBe(404);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-14
    test('TC-SCRUM-13-014 Every Events API call responds within 2 seconds', { tag: SCRUM13 }, async ({ authApi }) => {
      const max = data.eventsApi.maxResponseMs;
      const timed = async <T>(call: () => Promise<T>) => {
        const start = Date.now();
        const result = await call();
        return { result, ms: Date.now() - start };
      };
      let id = 0;
      let body = eventBody();

      await test.step('1. Time POST /events (all required fields).', async () => {
        const { result, ms } = await timed(() => createEvent(authApi, body));
        expect(result.response.status()).toBe(201);
        id = result.event.id;
        // Expected: Each response arrives within 2 seconds.
        expect(ms).toBeLessThanOrEqual(max);
      });

      await test.step('2. Time GET /events/{id}.', async () => {
        const { result, ms } = await timed(() => authApi.get(endpoints.events.byId(id)));
        expect(result.status()).toBe(200);
        expect(ms).toBeLessThanOrEqual(max);
      });

      await test.step('3. Time GET /events.', async () => {
        const { result, ms } = await timed(() => authApi.get(endpoints.events.list));
        expect(result.status()).toBe(200);
        expect(ms).toBeLessThanOrEqual(max);
      });

      await test.step('4. Time PUT /events/{id} (full body, new price).', async () => {
        body = { ...body, price: data.eventsApi.newPrice };
        const { result, ms } = await timed(() => authApi.put(endpoints.events.byId(id), { data: body }));
        expect(result.status()).toBe(200);
        expect(ms).toBeLessThanOrEqual(max);
      });

      await test.step('5. Time DELETE /events/{id}.', async () => {
        const { result, ms } = await timed(() => authApi.delete(endpoints.events.byId(id)));
        expect(result.status()).toBe(200);
        expect(ms).toBeLessThanOrEqual(max);
      });
    });

    // Jira: SCRUM-16 | Covers: REQ-SCRUM-16-10
    test('TC-SCRUM-16-011 limit caps the number of returned events', { tag: ['@api', '@SCRUM-16'] }, async ({ authApi }) => {
      const [first, second] = data.eventsPage.limits;
      for (const [n, limit] of [[1, first], [2, second]]) {
        await test.step(`${n}. Send GET /events?limit=${limit}.`, async () => {
          const response = await authApi.get(endpoints.events.list, { params: { limit } });
          expect(response.status()).toBe(200);
          const events = ((await response.json()) as { data: Event[] }).data;
          // Expected: the number of returned events is not more than the limit sent.
          expect(events.length).toBeLessThanOrEqual(limit);
        });
      }
    });
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-10
    test('TC-SCRUM-12-011 GET /events with no token returns 401', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send GET /events without an Authorization header.', async () => {
        const response = await api.get(endpoints.events.list);
        // Expected: GET /events returns 401.
        expect(response.status()).toBe(401);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-10
    test('TC-SCRUM-12-012 GET /events with a bad token returns 401', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send GET /events with header `Authorization: Bearer bad`.', async () => {
        const response = await api.get(endpoints.events.list, { headers: { Authorization: `Bearer ${data.authApi.badToken}` } });
        // Expected: GET /events returns 401.
        expect(response.status()).toBe(401);
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-09
    test('TC-SCRUM-13-009 Create without a required field returns 400 Validation failed naming the field', { tag: SCRUM13 }, async ({ authApi }) => {
      await test.step('1. For each field in title, category, venue, city, eventDate, price, totalSeats: send POST /events with a full valid body but without that field.', async () => {
        for (const field of data.eventsApi.requiredFields) {
          const body: Record<string, unknown> = { ...eventBody() };
          delete body[field];
          const response = await authApi.post(endpoints.events.create, { data: body });
          const json = (await response.json()) as { error: string; details: { field: string }[]; data?: Event };
          created.push(...(json.data?.id ? [json.data.id] : []));
          // Expected: Each POST /events returns 400.
          expect(response.status(), `without ${field}`).toBe(400);
          // Expected: The error is "Validation failed".
          expect(json.error, `without ${field}`).toBe(messages.validation.eventsApi.validationFailed);
          // Expected: The details contain an entry naming the missing field.
          expect(json.details, `without ${field}`).toContainEqual(expect.objectContaining({ field }));
        }
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-10
    test('TC-SCRUM-13-010 GET on an unknown id returns 404', { tag: SCRUM13 }, async ({ authApi }) => {
      const id = data.eventsApi.unknownId;
      await test.step('1. Send GET /events/99999999.', async () => {
        const response = await authApi.get(endpoints.events.byId(id));
        // Expected: Returns 404.
        expect(response.status()).toBe(404);
        // Expected: The error is "Event with id 99999999 not found".
        expect(((await response.json()) as { error: string }).error).toBe(messages.validation.eventsApi.notFound(id));
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-11
    test('TC-SCRUM-13-011 PUT on an unknown id returns 404', { tag: SCRUM13 }, async ({ authApi }) => {
      const id = data.eventsApi.unknownId;
      await test.step('1. Send PUT /events/99999999 with a full valid body (title, category, venue, city, eventDate, price, totalSeats).', async () => {
        const response = await authApi.put(endpoints.events.byId(id), { data: eventBody() });
        // Expected: Returns 404.
        expect(response.status()).toBe(404);
        // Expected: The error is "Event with id 99999999 not found".
        expect(((await response.json()) as { error: string }).error).toBe(messages.validation.eventsApi.notFound(id));
      });
    });

    // Jira: SCRUM-13 | Covers: REQ-SCRUM-13-12
    test('TC-SCRUM-13-012 DELETE on an unknown id returns 404', { tag: SCRUM13 }, async ({ authApi }) => {
      const id = data.eventsApi.unknownId;
      await test.step('1. Send DELETE /events/99999999.', async () => {
        const response = await authApi.delete(endpoints.events.byId(id));
        // Expected: Returns 404.
        expect(response.status()).toBe(404);
        // Expected: The error is "Event with id 99999999 not found".
        expect(((await response.json()) as { error: string }).error).toBe(messages.validation.eventsApi.notFound(id));
      });
    });
  });
});
