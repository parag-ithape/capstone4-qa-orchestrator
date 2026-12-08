# LP-Automation blueprint (for new frameworks only)

```
playwright.config.js        run settings, projects, reporters
global-setup/login.setup.js one login → auth/authState.json
config/
  env.config.js             TEST_ENV → { ui.baseUrl, api.baseUrl }; throw on unknown env
  users.config.example.js   reads TEST_USERNAME / TEST_PASSWORD (real file gitignored)
  locators.config.js        selectors by module → screen, plus `path` and `apis`
  testData.config.js        input data per module (`default` + variants)
  messages.config.js        expected UI copy; functions for dynamic text
  jira.config.js            issueUrl() for Allure links
pages/
  BasePage.js               navigate, click, fill, fillMasked, waits, dropdown helpers
  <Module>Page.js           goto(), waitForReady(), locator getters, actions
utils/                      logger, formatting, API helpers
tests/
  smoke/  ui/<module>/  api/  recon/
docs/<Module>/              requirements.md, test-cases.md (gitignored)
.github/workflows/          manual smoke job
```

Dependencies: `tests → pages → BasePage`; `tests/pages → config, utils`. Config never imports pages/tests.

## Global login

```js
const path = require('path');
const { chromium } = require('@playwright/test');
const env = require('../config/env.config');
const users = require('../config/users.config');
const locators = require('../config/locators.config');

module.exports = async function globalSetup() {
  const browser = await chromium.launch({ headless: !!process.env.CI });
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto(env.ui.baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator(locators.login.username).fill(users.validUser.username);
  await page.locator(locators.login.password).fill(users.validUser.password);
  await page.locator(locators.login.loginButton).click();
  try {
    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 90_000 });
  } catch (error) {
    await page.screenshot({ path: path.join('test-results', 'login-failed.png') });
    throw error;
  }
  await context.storageState({ path: path.join(__dirname, '..', 'auth', 'authState.json') });
  await browser.close();
};
```
No `test.step` here — it only works inside a test.

## Page object

```js
const BasePage = require('./BasePage');
const locators = require('../config/locators.config');
const env = require('../config/env.config');

class ModulePage extends BasePage {
  constructor(page) {
    super(page);
    this.baseUrl = env.ui.baseUrl.replace('/login', '');
    this.l = locators.module.screen;
  }

  assertSessionIsValid() {
    if (this.page.url().includes('/login')) throw new Error('Auth session expired');
  }

  async goto() {
    await this.page.goto(`${this.baseUrl}${this.l.path}`, { waitUntil: 'domcontentloaded' });
    this.assertSessionIsValid();
    await this.page.locator(this.l.table).waitFor({ state: 'visible' });
  }

  table() { return this.page.locator(this.l.table); }
}
module.exports = ModulePage;
```

## Spec

```js
const { test, expect } = require('@playwright/test');
const ModulePage = require('../../../pages/ModulePage');
const copy = require('../../../config/messages.config').module;

test.describe('@module-smoke-gate Module', { tag: '@smoke' }, () => {
  test('User opens Module and the table loads from the API', async ({ page }) => {
    const mod = new ModulePage(page);
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/module') && r.ok()),
      mod.goto(),
    ]);
    const rows = (await response.json()).length;
    await test.step('Row count matches the API', async () => {
      await expect(mod.table().locator('tbody tr')).toHaveCount(rows);
    });
  });
});
```

## CI (GitHub Actions)

`workflow_dispatch` with a `suite` choice → `actions/setup-node` (cache npm) → `npm ci` → `npx playwright install chromium` → `curl -ksSf "$BASE_URL"` → `cp config/users.config.example.js config/users.config.js` → `npm run ${{ inputs.suite }}` → upload `playwright-report/` (always) and `test-results/` (on failure). Secrets: `BASE_URL`, `TEST_USERNAME`, `TEST_PASSWORD`.

## .gitignore

```
node_modules/
allure-results/
allure-report/
playwright-report/
test-results/
.playwright-mcp/
auth/authState.json
.env
.env.*
config/users.config.js
docs/
```

## package.json scripts

```json
"test": "playwright test",
"test:headed": "playwright test --headed",
"test:smoke": "playwright test --grep @smoke",
"test:<module>:smoke": "playwright test tests/ui/<module>/smoke-gate.spec.js",
"test:<module>:e2e": "playwright test tests/ui/<module> --grep @<module>-e2e",
"clean:reports": "rm -rf allure-results allure-report playwright-report test-results",
"allure:open": "allure generate ./allure-results --clean -o ./allure-report && allure open ./allure-report"
```
Dev deps: `@playwright/test`, `allure-playwright`, `allure-commandline`.
