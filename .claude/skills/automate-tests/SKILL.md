---
name: automate-tests
description: Phase 3. Generates Playwright tests from approved test cases with the Playwright generator, adds them to the module files in tests/ui|api|db, runs them and writes qa-runs/<KEY>/executions/<timestamp>/03-run-results.md.
argument-hint: <JIRA-KEY or feature>
---

Arguments: `$ARGUMENTS`. The first word is `<KEY>` (a Jira key like `SCRUM-6`, or a feature name).
`<analysis>` = `node tools/qa-run.mjs path analysis <KEY>` (the latest approved test cases).
Optional `only:<TC-ID>,<TC-ID>,...` (only the end-to-end run passes this): generate tests only for these test cases; `only:-` means generate none.
Tests that already exist for this story are never rewritten or added a second time, and a test case that an existing test in the same
module already checks is not added again. List it in 03 as a table row `| <TC-ID> ... | <covering TC-ID> ... | <module file> |`
(the end-to-end check reads that row, so it doesn't stop on a test case with no test of its own). Steps 6-8 (run, results, 03) are done as usual.

1. Check `<analysis>/02-test-cases.md` says `Status: APPROVED` (`APPROVED-AUTO` from an end-to-end run counts too). If not, stop and say so.
   Then run `node tools/qa-run.mjs start execution <KEY>`. It creates `qa-runs/<KEY>/executions/<timestamp>/` (a new one
   every run) and prints the path. Below, `<run>` means that folder. It refuses if `02-test-cases.md` isn't approved; then stop and say so.
2. Read `AUTOMATION.md`, `pages/`, `config/messages.config.ts`, `config/testData.config.ts` and the existing module files in `tests/ui/`,
   `tests/api/` and `tests/db/` first, so you reuse what exists and don't add a test that's already covered.
3. Decide the module for each test case (login, register, navigation, events, bookings, ...) and whether it's valid or invalid.
   UI → `tests/ui/<module>.spec.ts`, API → `tests/api/<module>.spec.ts`, DB → `tests/db/<module>.spec.ts`.
4. For each UI test case, use the `playwright-test-generator` agent. Give it the test case text and a draft file
   `tests/_draft/<TC-ID>.spec.ts`; the title must start with the TC-ID. Use `tests/seed.spec.ts` as the seed.
   Remind it: semantic locators, no `waitForTimeout`, assert every Expected Result, unique emails, no sample credentials.
   API test cases: write them with the `api` fixture from `support/fixtures` instead (no browser, no generator needed).
5. Move each draft into the framework from `AUTOMATION.md`, without changing what the test checks:
   - locators and actions go into the page object for that page in `pages/` (extend the class if it exists,
     create `<Name>Page.ts extends BasePage` with `path` and `ready()` if not). Keep the exact locators the generator used.
   - expected texts go into `config/messages.config.ts` (copied from `01-requirements.md`, with the REQ-ID, under validation / success / pageText), API paths into `config/endpoints.config.ts`, input data into `config/testData.config.ts`
   - add the test to its module file under `Valid scenarios` or `Invalid scenarios`, with `// Jira: <KEY> | Covers: <REQ-ID>`,
     tags (`@ui`/`@api`/`@db`, `@<KEY>`, and `@smoke` on 1–2 tests only: the story's core happy path, see `AUTOMATION.md` §6), one `test.step` per step, page-object calls and an
     `expect()` for every Expected Result. No raw locators. Add `<KEY>` to the file's `// Stories:` line.
   - use `signedInPage` for tests that need a signed-in user, `page` for signed-out ones
   - delete `tests/_draft/` when done
6. Run `node scripts/check-rules.mjs tests` and
   `npx tsc --noEmit --module esnext --moduleResolution bundler --target es2022 --strict --skipLibCheck --types node config/*.ts support/*.ts pages/*.ts $(find tests -name '*.ts')`.
   Fix any FAIL or type error. Then run `npx playwright test --grep "@<KEY>\b" --retries=0`, then `node tools/qa-run.mjs finish execution <KEY>`
   (copies the HTML report, results.json, junit.xml and failure traces into `<run>/`, adds a line to `qa-runs/<KEY>/history.md`,
   writes `<run>/summary.html` and refreshes `test-cases/<KEY>.xlsx` with the automated results).
   Regression (smoke): then run the other stories' `@smoke` tests once, because this story may have changed shared module files and page objects:
   `PLAYWRIGHT_JSON_OUTPUT_NAME=<run>/regression.json npx playwright test --grep "@smoke" --grep-invert "@<KEY>\b" --retries=0 --reporter=list,json --output=<run>/traces/regression`.
   (The full suite is `npm test`; run it only when the human asks.)
   Its results stay in `regression.json` and `traces/regression/`; the story's report, results.json and summary.html are not touched.
7. Write `<run>/03-run-results.md` (failure evidence is in `<run>/traces/`):

   ```
   # Run results: <KEY>
   Status: DRAFT
   Run: <timestamp>   Test cases from: analysis/<timestamp>
   Date: <date>   Passed: n   Failed: n
   Regression smoke (other stories): n passed, n failed

   | TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
   |---|---|---|---|---|---|---|
   ```
   Likely cause is one of: LOCATOR, TIMING, TEST_DATA (can be healed) or APP_BUG, ENVIRONMENT, UNKNOWN (cannot).
   If the regression run had failures, add them under the table in their own table (its first column must not be called `TC-ID`,
   because TC-IDs restart per story and the report tools would mix them up with this story's tests):

   ```
   ## Regression failures
   | Regression TC-ID | Story | Module file | Page object | Error (first line) | Likely cause |
   |---|---|---|---|---|---|
   ```
8. Run `node tools/qa-run.mjs phase automation <KEY> end`. It records the end time and token usage, and refreshes
   `summary.html` (now with the likely causes from 03 and the token usage) and the Excel file.
9. Reply with the pass/fail count and the page objects added or changed, plus the paths of 03 and `summary.html`. Stop there. The human approves before healing.
