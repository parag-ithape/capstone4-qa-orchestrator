// @ts-check
// Template based on LP-Automation playwright.config.js. Copy into a new project,
// then adjust the SETTINGS block and STATEFUL_SUITE (or delete it).
const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

const AUTH_STATE_PATH = path.join(__dirname, 'auth', 'authState.json');
const isCI = !!process.env.CI;

/* ============================
 * SETTINGS — change only here (env vars override)
 * ============================ */
const RUN_IN_PARALLEL = process.env.PARALLEL === 'true';
const WORKERS = Number(process.env.WORKERS) || (RUN_IN_PARALLEL ? 4 : 1);
const RUN_ALL_BROWSERS = process.env.ALL_BROWSERS === 'true';
const DEFAULT_BROWSER = process.env.BROWSER || 'chromium'; // chromium | firefox | webkit | edge
const HEADLESS = isCI || process.env.HEADLESS === 'true';
const MAXIMIZE = !isCI && !HEADLESS;
const VIEWPORT = { width: 1920, height: 1080 };
const BASE_URL = process.env.BASE_URL || 'https://example.com';

/* ============================
 * DO NOT CHANGE BELOW
 * ============================ */

function browserWindow(device) {
  if (MAXIMIZE) {
    // viewport: null is not allowed together with deviceScaleFactor.
    const { deviceScaleFactor: _dsf, ...rest } = device;
    return {
      ...rest,
      viewport: null,
      launchOptions: {
        ...(device.launchOptions || {}),
        args: [...(device.launchOptions?.args || []), '--start-maximized'],
      },
    };
  }
  return { ...device, viewport: VIEWPORT };
}

const ALL_PROJECTS = {
  chromium: { name: 'chromium', use: browserWindow(devices['Desktop Chrome']) },
  firefox: { name: 'firefox', use: browserWindow(devices['Desktop Firefox']) },
  webkit: { name: 'webkit', use: browserWindow(devices['Desktop Safari']) },
  edge: { name: 'edge', use: browserWindow({ ...devices['Desktop Edge'], channel: 'msedge' }) },
};

const browserProjects = RUN_ALL_BROWSERS
  ? Object.values(ALL_PROJECTS)
  : [ALL_PROJECTS[DEFAULT_BROWSER]];

/**
 * Optional stateful suite: every spec in STATEFUL_DIR works on one shared record.
 *   <name>-prepare   → *.setup.js, runs once
 *   <name>-parallel  → spec files in parallel, tests inside a file in order
 *   <name>-exclusive → @exclusive tests afterwards, one at a time
 * Set STATEFUL_SUITE = null to disable.
 */
const STATEFUL_SUITE = {
  name: 'pd',
  dir: /project-management[\\/]project-details[\\/]/,
  specs: /project-management[\\/]project-details[\\/].+\.spec\.js$/,
  setup: /project-management[\\/]project-details[\\/]prepare\.setup\.js$/,
};

const statefulProjects = STATEFUL_SUITE
  ? [
      {
        name: `${STATEFUL_SUITE.name}-prepare`,
        testMatch: STATEFUL_SUITE.setup,
        use: ALL_PROJECTS[DEFAULT_BROWSER].use,
      },
      {
        name: `${STATEFUL_SUITE.name}-parallel`,
        testMatch: STATEFUL_SUITE.specs,
        grepInvert: /@exclusive/,
        dependencies: [`${STATEFUL_SUITE.name}-prepare`],
        fullyParallel: false,
        use: ALL_PROJECTS[DEFAULT_BROWSER].use,
      },
      {
        name: `${STATEFUL_SUITE.name}-exclusive`,
        testMatch: STATEFUL_SUITE.specs,
        grep: /@exclusive/,
        dependencies: [`${STATEFUL_SUITE.name}-parallel`],
        fullyParallel: false,
        workers: 1,
        use: ALL_PROJECTS[DEFAULT_BROWSER].use,
      },
    ]
  : [];

const projects = [
  ...browserProjects.map((project) =>
    STATEFUL_SUITE ? { ...project, testIgnore: STATEFUL_SUITE.dir } : project
  ),
  ...statefulProjects,
];

module.exports = defineConfig({
  testDir: './tests',
  globalSetup: require.resolve('./global-setup/login.setup'),

  fullyParallel: RUN_IN_PARALLEL,
  workers: WORKERS,

  timeout: 90_000,
  expect: { timeout: 30_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['allure-playwright', { outputFolder: 'allure-results', detail: true, suiteTitle: false }],
  ],

  use: {
    baseURL: BASE_URL,
    headless: HEADLESS,
    storageState: AUTH_STATE_PATH,
    navigationTimeout: 60_000,
    actionTimeout: 30_000,
    ignoreHTTPSErrors: true,
    bypassCSP: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },

  projects,

  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
});
