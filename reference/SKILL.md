---
name: playwright-pom-framework
description: Set up, extend, or review a Playwright automation framework (page objects, config, global login, tagged specs, reports, CI). Adapts to the existing project's conventions; uses the LP-Automation blueprint only for new frameworks. Use when the user asks to set up an automation framework, add a module/page object/spec, configure playwright.config, or apply "the same framework design" in another project.
---

# Playwright Framework Skill

## Step 1 — Detect before you write (always)

Inspect the target project first and record:
- Language/module system: JS (CommonJS `require` / ESM `import`) or TypeScript.
- Test tool: Playwright? (If Cypress/WebdriverIO/Selenium, apply only Section 3 principles.)
- Where locators live: config file, inside page classes, or inline.
- Page object style: classes extending a base, fixtures (`test.extend`), or none.
- Auth: global setup + `storageState`, setup project, or per-test login.
- Existing `playwright.config.*`, tag scheme, npm scripts, reporters, CI.

**Rule:** if the project already has a convention, follow it. Never move files or change the structure unless the user asks. Suggest changes from Section 3 instead.

## Step 2 — Choose a mode

| Situation | Do |
|---|---|
| New / empty project | Scaffold with the blueprint in [references/blueprint.md](references/blueprint.md) and config from [references/playwright.config.template.js](references/playwright.config.template.js) |
| Existing framework, add module/spec | Copy the closest existing page/spec as the pattern; match naming, imports, comments |
| Review `playwright.config` | Compare against the checklist in Section 4 and report gaps; don't edit until confirmed |

Convert templates to the project's language (TS types, `import`/`export`) when needed.

## Step 3 — Principles (apply in every framework)

- **Waits:** no `waitForTimeout`. Use web-first `expect(...)`, `locator.waitFor`, `page.waitForResponse`, `expect.poll`.
- **Locators:** prefer `getByRole` / `role=` → `data-testid` → text/regex → stable attributes → CSS. Avoid XPath and `nth-child`.
- **Single source:** selectors, test data and expected UI messages each live in one place (config files or page classes — whatever the project uses), never duplicated in specs.
- **Page objects:** expose actions and Locators; assertions stay in specs. Every `goto` ends with a "ready" wait on a real element/API. Keep classes under ~800 lines — split per submodule.
- **Auth:** log in once, save `storageState`, reuse it. Fail fast if a page redirects to login.
- **Secrets:** credentials from env vars only; committed example config; mask secrets in report steps.
- **Specs:** behaviour-sentence titles, `test.step` groups, tags (`@<module>-smoke-gate` + `@smoke`, `@<module>-e2e`, `@exclusive` for shared-state tests). Tests are independent unless in a `serial` describe.
- **Smoke gate:** open module → one critical action → one critical outcome, cross-checked with the API response.
- **Data:** unique names (timestamp suffix), clean up what you create.
- **Scripts:** one npm script per suite (`test:<module>:smoke`, `test:<module>:e2e`).
- **CI:** headless, retries, `forbidOnly`, upload HTML report always and traces/videos on failure; secrets via CI secrets.

## Step 4 — playwright.config checklist

- [ ] One clearly marked "settings" block (parallel, workers, browsers, headless, viewport) — env vars can override.
- [ ] `fullyParallel` and `workers` agree (`workers: 1` when serial); CI can set workers via env.
- [ ] Timeouts set: test ~90s, expect ~30s, action ~30s, navigation ~60s (tune per app).
- [ ] `globalSetup` or a `setup` project producing `storageState`; global setup respects the same browser/headless settings.
- [ ] Reporters: `list` + `html` (`open: 'never'`) + optional `allure-playwright`.
- [ ] Artifacts: `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`, `trace: 'retain-on-failure'` (`on-first-retry` gives no trace locally when retries are 0).
- [ ] CI: `headless` forced, `retries: 2`, `forbidOnly: true`.
- [ ] `baseURL` set in `use` so specs can `page.goto('/path')`.
- [ ] Maximized headed mode removes `deviceScaleFactor` and sets `viewport: null`.
- [ ] Stateful suites use chained projects (prepare → parallel → exclusive) with `testIgnore` on browser projects.
- [ ] `ignoreHTTPSErrors` / `bypassCSP` only if the test env needs them.

## Step 5 — Verify

Run the new/changed spec on one browser (`npx playwright test <path> --project=chromium`), fix until green, then report what was added and any principle the existing project breaks (as suggestions, not edits).
