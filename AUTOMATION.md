# Automation rules

Framework design: Page Object Model, taken from the `playwright-pom-framework` blueprint and adapted to this project
(TypeScript, ES modules).
Used by `/automate-tests` (writing) and `/heal-tests` (fixing). CLAUDE.md rules 4–8 still apply.

## 1. Structure
```
pages/                      page objects, separate from tests (easy to track and reuse)
  BasePage.ts               goto() + ready wait, fail fast on redirect to /login
  <Name>Page.ts             one class per page: locators + actions, no assertions
  NavBar.ts                 components shared by many pages
  flows.ts                  multi-page actions (registerAccount, registerAndSignIn), waits only
config/                     settings and expected values, one place each (no locators: those stay in page objects)
  env.config.ts             reads .env: baseUrl, apiBaseUrl, testUser (run settings stay in playwright.config.ts)
  endpoints.config.ts       API paths (no leading slash), e.g. endpoints.events.byId(id)
  messages.config.ts        expected UI text from the requirements: validation / success / pageText, by page
  testData.config.ts        test input data from the test cases, plus uniqueEmail(), uniqueEventTitle(), futureEventDate()
support/
  fixtures.ts               test + expect, baseURL, user, api, authApi, signedInPage (one login per worker), uniqueEmail
tests/                      only test cases
  ui/<module>.spec.ts       browser tests, one file per module (login, register, navigation, events, bookings, ...)
  api/<module>.spec.ts      API tests, same modules
  db/<module>.spec.ts       database checks, if a story needs them
  seed.spec.ts              start state for the Playwright generator (not a test case)
qa-runs/<JIRA-KEY>/         requirements, test cases and run results stay per Jira story, one timestamped folder per run
```
Dependencies go one way: `tests → pages → BasePage`, `tests → support → config` and `tests → config`. Files in `config/` import
nothing from the project (only `env.config.ts` reads `.env`). `fixtures.ts` uses `LoginPage` only for the one-time login. Nothing imports a test file. The saved session is in `.auth/` (not committed).

## 2. Module files (not one file per Jira story)
- Tests are grouped by **module** (the feature area of the app), not by Jira story. `tests/ui/login.spec.ts` holds every
  login scenario from every story; `tests/ui/register.spec.ts` every registration scenario.
- Each module file has one `test.describe('<Module>')` with two groups inside:
  `test.describe('Valid scenarios')` (the happy paths) and `test.describe('Invalid scenarios')` (errors, validation, no access).
- A new story adds its tests to the module file they belong to. Only create a new module file for a new area of the app.
  Before adding a test, check the module file for one that already covers the same thing.
- A test that spans two areas goes in the module of what it checks (e.g. "logout ends the session" → login).
- The Jira story stays traceable through the `@<JIRA-KEY>` tag and the comment above each test.
## 3. Page objects (`pages/`)
- One class per page (`LoginPage`, `RegisterPage`, `HomePage`, ...), extending `BasePage`. Split a class when it passes ~300 lines.
- Each class has `path`, a `ready()` locator (a real element that shows the page has loaded), locator getters and actions
  (`register(...)`, `openAdminMenu()`).
- **All locators live in page objects.** Specs never call `page.getBy...` / `page.locator(...)` directly.
- **No `expect()` in page objects.** They return Locators. Specs do the checking.
- `goto()` always ends with the ready wait, and throws if a signed-in page was redirected to `/login`.
- Before adding a page object or a locator, check whether it already exists. Extend it; don't copy it.

## 4. Locators
- `getByRole` > `getByLabel` > `getByTestId` > text > CSS. No XPath, no `nth-child`.
- No `.nth()` / `.first()` / `.last()` unless filtered first (`.filter({ hasText })`).
- Use only locators the Playwright generator actually ran against the app. Don't guess one.

## 5. One place each for text, endpoints and data (`config/`)
- Expected UI text goes in `config/messages.config.ts`, under `validation` (error messages), `success` (success messages)
  or `pageText` (headings, labels, empty states), then by page, with the Jira key and REQ-ID it comes from:
  `validation: { register: { passwordMismatch: 'Passwords do not match', // SCRUM-6 REQ-EVENTHUB-04 } }`.
  Specs use `messages.validation.register.passwordMismatch`. The text is copied exactly from `01-requirements.md`.
  Never take it from what the app shows.
- API paths go in `config/endpoints.config.ts`; specs and fixtures never write a path string themselves.
- Input data goes in `config/testData.config.ts`, grouped by page, with a `default` plus variants. Values come from the test case.
- `.env` values are read only through `config/env.config.ts`.
- Locators are not config: they stay in the page objects (section 3), because most need the page and parameters
  (e.g. the card with a given title) and must stay `getByRole`/`getByLabel` locators.
- Unique values per run: `uniqueEmail()`, or `Date.now()` in names.

## 6. Tests (`tests/ui|api|db/<module>.spec.ts`)
- `import { test, expect } from '../../support/fixtures'`, never from `@playwright/test`. Page objects from `../../pages/...`, messages, endpoints and data from `../../config/...`.
- File header: `// Module: <name> (<path>)` and `// Stories: <JIRA-KEY>, ... (test cases in qa-runs/<JIRA-KEY>/analysis/<latest>/02-test-cases.md)`.
  Add each new story key to that list.
- Above each test: `// Jira: <JIRA-KEY> | Covers: <REQ-ID>`.
- `test('<TC-ID> <behaviour sentence from the test case>', { tag: [...] }, ...)`.
- Tags: `@ui`, `@api` or `@db`; `@<JIRA-KEY>` (e.g. `@SCRUM-6`); `@exclusive` when the test changes data other tests use.
- `@smoke` is a small, fast set, not "every High test": 1–2 tests per story that prove its core happy path works end to end
  (e.g. sign in lands on home, create an event, book a ticket). Not on validation/error cases, slow timing checks, or tests
  that fail on a known app bug. The smoke set runs as regression after `/automate-tests` and in GitHub Actions on every push to `main`.
- Each test case step becomes `test.step('<n>. <step text>', ...)`, in the same order.
- Every Expected Result becomes at least one `expect()`, using `config/messages.config.ts` for the text.
- No `if`/`try`/`catch` in tests. A test passes or fails.

## 7. Signing in
- Tests that need a signed-in user use the `signedInPage` fixture. It logs in once per worker and reuses the session (`storageState`).
- Tests about signing in, registering or being signed out use the normal `page`, which starts signed out.
- Credentials come only from `.env` through the fixtures. Never put them in a spec, a step title, a log or `console.log`.
  Never use the public sample credentials shown on the app's login page.

## 8. Waiting
- No `waitForTimeout`, no sleeps.
- Use web-first `expect(...)`, `locator.waitFor()`, `expect.poll()`, or `page.waitForResponse()` started together with the action:
  `await Promise.all([page.waitForResponse(r => r.url().includes('/api/...') && r.ok()), page.someAction()])`.

## 9. Test independence and cleanup
- Tests don't depend on each other or on the run order. Each test sets up what it needs.
- If a test creates something it can delete through the app or API, it deletes it at the end.

## 10. API and DB tests
- Use the `api` fixture with paths without a leading slash: `api.post('auth/login', ...)`. A leading slash would drop `/api`.
- Check the status code and the body fields named in the test case.
- DB checks go in `tests/db/` only when a requirement names stored data; connection settings come from `.env`.

## 11. Before running and healing
- `node scripts/check-rules.mjs tests` must print PASS for every file.
- Run one story: `npx playwright test --grep "@SCRUM-6\b" --retries=0` (`\b` so it does not also match @SCRUM-60). One module: `npx playwright test tests/ui/login.spec.ts`.
- Healing fixes locators in the page object (one fix heals every test that uses it). Healing never changes `expect()`
  lines or `config/messages.config.ts`, because that would change what is being tested.

## 12. Config, scripts and CI
- `playwright.config.ts` has one SETTINGS block; env vars override it: `PARALLEL`, `WORKERS`, `BROWSER`, `ALL_BROWSERS`, `HEADED`.
  It loads `.env`, and gives reports (`list`, `html` in `playwright-report/`, `json`, plus Allure if `allure-playwright` is installed),
  screenshot/video/trace on failure, and `retries: 2` only in CI.
- npm scripts: `test` (full suite), `test:headed`, `test:smoke` (the `@smoke` set), `test:ui`, `test:api`, `test:db`, `test:all-browsers`, `report`, `clean:reports`.
  One story: `npm run test:story -- @SCRUM-6`.
- Reports per run: `list`, `html`, `json` and `junit` (`test-results/junit.xml`); `tools/qa-run.mjs finish` copies them into the
  execution folder and writes `summary.html`.
- CI: `.github/workflows/playwright.yml` runs `test:smoke` on every push to `main` (a merged PR) and on pull requests to `main`;
  a manual run can pick another suite. The `.env` values come from repo secrets.
- Login once per worker uses the `signedInPage` fixture, not `globalSetup`, so signed-out tests stay possible.
