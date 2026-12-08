// Module: Auth API (/auth/register, /auth/login, /auth/me)
// Stories: SCRUM-12 (test cases in qa-runs/SCRUM-12/analysis/<latest>/02-test-cases.md)
import { endpoints } from '../../config/endpoints.config';
import { test, expect, uniqueEmail } from '../../support/fixtures';
import { data } from '../../config/testData.config';

const password = data.register.validPassword;
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

test.describe('Auth API', () => {
  test.describe('Valid scenarios', () => {
    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-01
    test('TC-SCRUM-12-001 Register with a new unique email returns 201 and a token', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send POST /auth/register with a new unique email and a valid password (not printed).', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email: uniqueEmail(), password } });
        // Expected: POST /auth/register returns 201.
        expect(response.status()).toBe(201);
        const body = (await response.json()) as { success: boolean; token: string };
        // Expected: The response has success=true.
        expect(body.success).toBe(true);
        // Expected: The response contains a token.
        expect(body.token).toEqual(expect.any(String));
        expect(body.token.length).toBeGreaterThan(0);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-03
    test('TC-SCRUM-12-005 Login with valid credentials returns 200, token and user', { tag: ['@api', '@SCRUM-12', '@smoke'] }, async ({ api }) => {
      const email = uniqueEmail();

      await test.step('1. Register a new unique email via POST /auth/register.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        expect(response.status()).toBe(201);
      });

      await test.step('2. Send POST /auth/login with the same email and password.', async () => {
        const response = await api.post(endpoints.auth.login, { data: { email, password } });
        // Expected: POST /auth/login returns 200.
        expect(response.status()).toBe(200);
        const body = (await response.json()) as { success: boolean; token: string; user: { id: number; email: string } };
        // Expected: The response has success=true.
        expect(body.success).toBe(true);
        // Expected: The response contains a token.
        expect(body.token).toEqual(expect.any(String));
        expect(body.token.length).toBeGreaterThan(0);
        // Expected: The response contains user.id and user.email.
        expect(body.user.id).toBeDefined();
        expect(body.user.email).toBe(email);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-08
    test('TC-SCRUM-12-008 GET /auth/me with a valid token returns the registered email', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      const email = uniqueEmail();
      let token = '';

      await test.step('1. Register a new unique email via POST /auth/register and keep the token.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        expect(response.status()).toBe(201);
        token = ((await response.json()) as { token: string }).token;
      });

      await test.step('2. Send GET /auth/me with header `Authorization: Bearer <token>`.', async () => {
        const response = await api.get(endpoints.auth.me, { headers: bearer(token) });
        // Expected: GET /auth/me returns 200 with the same email that was registered.
        expect(response.status()).toBe(200);
        expect(((await response.json()) as { user: { email: string } }).user.email).toBe(email);
      });

      await test.step('3. Log in with the same credentials via POST /auth/login and send GET /auth/me with the login token.', async () => {
        const login = await api.post(endpoints.auth.login, { data: { email, password } });
        expect(login.status()).toBe(200);
        const loginToken = ((await login.json()) as { token: string }).token;
        const response = await api.get(endpoints.auth.me, { headers: bearer(loginToken) });
        // Expected: With the login token, GET /auth/me returns 200 with the same email.
        expect(response.status()).toBe(200);
        expect(((await response.json()) as { user: { email: string } }).user.email).toBe(email);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-12
    test('TC-SCRUM-12-015 Auth API responses arrive within 2 seconds', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      const email = uniqueEmail();
      const limit = data.authApi.maxResponseMs;
      let token = '';

      await test.step('1. Send POST /auth/register with a new unique email and measure the response time.', async () => {
        const start = Date.now();
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        const ms = Date.now() - start;
        expect(response.status()).toBe(201);
        token = ((await response.json()) as { token: string }).token;
        // Expected: Each response arrives within 2 seconds.
        expect(ms).toBeLessThanOrEqual(limit);
      });

      await test.step('2. Send POST /auth/login with the same credentials and measure the response time.', async () => {
        const start = Date.now();
        const response = await api.post(endpoints.auth.login, { data: { email, password } });
        const ms = Date.now() - start;
        expect(response.status()).toBe(200);
        // Expected: Each response arrives within 2 seconds.
        expect(ms).toBeLessThanOrEqual(limit);
      });

      await test.step('3. Send GET /auth/me with the token and measure the response time.', async () => {
        const start = Date.now();
        const response = await api.get(endpoints.auth.me, { headers: bearer(token) });
        const ms = Date.now() - start;
        expect(response.status()).toBe(200);
        // Expected: Each response arrives within 2 seconds.
        expect(ms).toBeLessThanOrEqual(limit);
      });
    });
  });

  test.describe('Invalid scenarios', () => {
    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-02
    test('TC-SCRUM-12-002 Register with an already registered email returns 400', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      const email = uniqueEmail();

      await test.step('1. Send POST /auth/register with a new unique email and a valid password.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        expect(response.status()).toBe(201);
      });

      await test.step('2. Send POST /auth/register again with the same email.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        // Expected: The second POST /auth/register returns 400.
        expect(response.status()).toBe(400);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-06
    test('TC-SCRUM-12-003 Register with a badly formatted email returns 400', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send POST /auth/register with a badly formatted email (for example without @) and a valid password.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email: data.authApi.badEmail, password } });
        // Expected: POST /auth/register returns 400.
        expect(response.status()).toBe(400);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-07
    test('TC-SCRUM-12-004 Register with a password under 6 characters returns 400', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send POST /auth/register with a unique email and a password of 5 characters.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email: uniqueEmail(), password: data.authApi.shortPassword } });
        // Expected: POST /auth/register returns 400.
        expect(response.status()).toBe(400);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-04
    test('TC-SCRUM-12-006 Login with a wrong password returns 400', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      const email = uniqueEmail();

      await test.step('1. Register a new unique email via POST /auth/register.', async () => {
        const response = await api.post(endpoints.auth.register, { data: { email, password } });
        expect(response.status()).toBe(201);
      });

      await test.step('2. Send POST /auth/login with that email and a different password.', async () => {
        const response = await api.post(endpoints.auth.login, { data: { email, password: data.login.wrongPassword } });
        // Expected: POST /auth/login returns 400.
        expect(response.status()).toBe(400);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-05
    test('TC-SCRUM-12-007 Login with an email that has no account returns 404', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send POST /auth/login with that unregistered email and any password.', async () => {
        const response = await api.post(endpoints.auth.login, { data: { email: uniqueEmail(), password } });
        // Expected: POST /auth/login returns 404.
        expect(response.status()).toBe(404);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-09
    test('TC-SCRUM-12-009 GET /auth/me with no token returns 401', { tag: ['@api', '@SCRUM-12', '@smoke'] }, async ({ api }) => {
      await test.step('1. Send GET /auth/me without an Authorization header.', async () => {
        const response = await api.get(endpoints.auth.me);
        // Expected: GET /auth/me returns 401.
        expect(response.status()).toBe(401);
      });
    });

    // Jira: SCRUM-12 | Covers: REQ-SCRUM-12-09
    test('TC-SCRUM-12-010 GET /auth/me with a bad token returns 401', { tag: ['@api', '@SCRUM-12'] }, async ({ api }) => {
      await test.step('1. Send GET /auth/me with header `Authorization: Bearer bad`.', async () => {
        const response = await api.get(endpoints.auth.me, { headers: bearer(data.authApi.badToken) });
        // Expected: GET /auth/me returns 401.
        expect(response.status()).toBe(401);
      });
    });
  });
});
