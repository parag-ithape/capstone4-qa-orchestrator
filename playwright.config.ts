// Based on the playwright-pom-framework config template, adapted to this project (TypeScript, ES modules).
import { defineConfig, devices, type Project } from '@playwright/test';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

// Load .env so baseURL is set for the tests and for the Playwright MCP agents.
if (existsSync('.env')) process.loadEnvFile('.env');

const isCI = !!process.env.CI;

/* ============================
 * SETTINGS: change only here (env vars override)
 * ============================ */
const RUN_IN_PARALLEL = process.env.PARALLEL === 'true';
const WORKERS = Number(process.env.WORKERS) || (RUN_IN_PARALLEL ? 4 : 1);
const RUN_ALL_BROWSERS = process.env.ALL_BROWSERS === 'true';
const DEFAULT_BROWSER = (process.env.BROWSER || 'chromium') as BrowserName; // chromium | firefox | webkit
const HEADLESS = isCI || process.env.HEADED !== 'true'; // headed only with HEADED=true (npm run test:headed)
const VIEWPORT = { width: 1920, height: 1080 };

/* ============================
 * DO NOT CHANGE BELOW
 * ============================ */
type BrowserName = 'chromium' | 'firefox' | 'webkit';

const ALL_PROJECTS: Record<BrowserName, Project> = {
  chromium: { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: VIEWPORT } },
  firefox: { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: VIEWPORT } },
  webkit: { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: VIEWPORT } },
};

// Allure is added only when `allure-playwright` is installed (npm i -D allure-playwright).
const hasAllure = (() => {
  try { createRequire(import.meta.url).resolve('allure-playwright'); return true; } catch { return false; }
})();

export default defineConfig({
  testDir: './tests',

  fullyParallel: RUN_IN_PARALLEL,
  workers: WORKERS,

  timeout: 30_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['json', { outputFile: process.env.PW_JSON_OUTPUT ?? 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }], // standard format for CI tools (GitHub Actions, Jenkins)
    ...(hasAllure ? [['allure-playwright', { resultsDir: 'allure-results', detail: true, suiteTitle: false }] as const] : []),
  ],

  use: {
    baseURL: process.env.BASE_URL,
    headless: HEADLESS,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects: RUN_ALL_BROWSERS ? Object.values(ALL_PROJECTS) : [ALL_PROJECTS[DEFAULT_BROWSER]],

  forbidOnly: true,
  retries: isCI ? 2 : 0,
});
