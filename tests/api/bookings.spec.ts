// Module: Bookings API (/bookings)
// Stories: SCRUM-12 (test cases in qa-runs/SCRUM-12/analysis/<latest>/02-test-cases.md)
import { endpoints } from '../../config/endpoints.config';
import { test, expect } from '../../support/fixtures';
import { data } from '../../config/testData.config';

test.describe('Bookings API', () => {
  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-11
    test('TC-SCRUM-12-013 GET /bookings with no token returns 401', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send GET /bookings without an Authorization header.', async () => {
        const response = await api.get(endpoints.bookings.list);
        // Expected: GET /bookings returns 401.
        expect(response.status()).toBe(401);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-11
    test('TC-SCRUM-12-014 GET /bookings with a bad token returns 401', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send GET /bookings with header `Authorization: Bearer bad`.', async () => {
        const response = await api.get(endpoints.bookings.list, { headers: { Authorization: `Bearer ${data.authApi.badToken}` } });
        // Expected: GET /bookings returns 401.
        expect(response.status()).toBe(401);
      });
    });
  });
});
