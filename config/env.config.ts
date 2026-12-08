// Environment settings, read from .env (never edit .env from code; never print the password).
// Run settings (timeouts, workers, browsers, reporters) stay in playwright.config.ts.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set in .env`);
  return value;
}

export type User = { email: string; password: string };

export const env = {
  /** The EventHub web app (BASE_URL). */
  get baseUrl(): string { return required('BASE_URL'); },
  /** The EventHub API, always ending in "/" so relative endpoint paths keep the /api prefix (API_BASE_URL). */
  get apiBaseUrl(): string { return required('API_BASE_URL').replace(/\/?$/, '/'); },
  /** The team test account (TEST_USER_EMAIL / TEST_USER_PASSWORD). */
  get testUser(): User { return { email: required('TEST_USER_EMAIL'), password: required('TEST_USER_PASSWORD') }; },
};
