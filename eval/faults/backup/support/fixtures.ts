// Shared fixtures for all EventHub tests. Import { test, expect } from here, not from '@playwright/test'.
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LoginPage } from '../pages/LoginPage';
import { env, type User } from '../config/env.config';
import { endpoints } from '../config/endpoints.config';

export type { User };
export { uniqueEmail } from '../config/testData.config';

type TestFixtures = { user: User; api: APIRequestContext; authApi: APIRequestContext; signedInPage: Page };
type WorkerFixtures = { authFile: string };

export const test = base.extend<TestFixtures, WorkerFixtures>({
  baseURL: async ({}, use) => {
    await use(env.baseUrl);
  },

  user: async ({}, use) => {
    await use(env.testUser);
  },

  api: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({ baseURL: env.apiBaseUrl });
    await use(api);
    await api.dispose();
  },

  // API client signed in as the .env test user (POST auth/login, then a Bearer token on every call).
  // Used for test setup and cleanup, e.g. creating and deleting events (SCRUM-7).
  authApi: async ({ playwright, user }, use) => {
    const baseURL = env.apiBaseUrl;
    const login = await playwright.request.newContext({ baseURL });
    const response = await login.post(endpoints.auth.login, { data: user });
    if (!response.ok()) throw new Error(`API login failed with status ${response.status()}`);
    const { token } = (await response.json()) as { token: string };
    await login.dispose();
    const api = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
    await use(api);
    await api.dispose();
  },

  // Logs in once per worker through the login page and saves the session (cookies + localStorage).
  authFile: [async ({ browser }, use, workerInfo) => {
    const dir = fileURLToPath(new URL('../.auth/', import.meta.url));
    mkdirSync(dir, { recursive: true });
    const file = `${dir}user-${workerInfo.parallelIndex}.json`;
    const context = await browser.newContext({ baseURL: env.baseUrl });
    const page = await context.newPage();
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(env.testUser.email, env.testUser.password);
    await page.waitForURL((url) => url.pathname !== '/login');
    await context.storageState({ path: file });
    await context.close();
    await use(file);
  }, { scope: 'worker' }],

  // A page that is already signed in as the .env test user. `page` stays signed out.
  signedInPage: async ({ browser, authFile, baseURL }, use) => {
    const context = await browser.newContext({ storageState: authFile, baseURL });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect };
