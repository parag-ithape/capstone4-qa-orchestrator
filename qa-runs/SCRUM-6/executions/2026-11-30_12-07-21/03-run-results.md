# Run results: SCRUM-6
Status: APPROVED
Date: 2026-11-30   Passed: 11   Failed: 1
<!-- Reviewer: check each failure and its likely cause, then change DRAFT to APPROVED to allow /heal-tests SCRUM-6. -->

Command: `npx playwright test tests/SCRUM-6 --retries=0` (chromium, 1 worker)
Checks before the run: `check-rules` PASS for all 12 files, `tsc` no errors, no raw locators in specs.

**Moved after this run (same day):** the 12 tests were regrouped by module, with no change to steps or `expect()` lines (checked line by line).
They are now in `tests/ui/login.spec.ts`, `tests/ui/register.spec.ts` and `tests/ui/navigation.spec.ts`, tagged `@SCRUM-6`.
Page objects moved to `pages/`, fixtures/messages/data to `support/`. Run this story now with `npx playwright test --grep "@SCRUM-6\b" --retries=0`.

| TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
|---|---|---|---|---|---|---|
| TC-EVENTHUB-001 | tests/ui/login.spec.ts | Invalid | none | pass | | |
| TC-EVENTHUB-002 | tests/ui/register.spec.ts | Valid | LoginPage, RegisterPage | pass | | |
| TC-EVENTHUB-003 | tests/ui/register.spec.ts | Invalid | RegisterPage | pass | | |
| TC-EVENTHUB-004 | tests/ui/register.spec.ts | Invalid | RegisterPage | pass | | |
| TC-EVENTHUB-005 | tests/ui/register.spec.ts | Valid | RegisterPage, LoginPage | pass | | |
| TC-EVENTHUB-006 | tests/ui/login.spec.ts | Valid | flows, LoginPage, HomePage | pass | | |
| TC-EVENTHUB-007 | tests/ui/navigation.spec.ts | Valid | flows, NavBar | pass | | |
| TC-EVENTHUB-008 | tests/ui/navigation.spec.ts | Valid | flows, NavBar | pass | | |
| TC-EVENTHUB-009 | tests/ui/login.spec.ts | Valid | flows, NavBar | pass | | |
| TC-EVENTHUB-010 | tests/ui/login.spec.ts | Invalid | flows (registerAccount), LoginPage | fail | `page.waitForURL: Test timeout of 30000ms exceeded.` (pages/flows.ts:12) | TIMING |
| TC-EVENTHUB-011 | tests/ui/login.spec.ts | Invalid | LoginPage | pass | | |
| TC-EVENTHUB-012 | tests/ui/login.spec.ts | Valid | flows, NavBar | pass | | |

## About the failure
- TC-EVENTHUB-010 failed in step 1 ("Register a new account"), before anything the test case checks.
  After clicking "Create Account" the page stayed on `/register`: the form was filled correctly, no error was shown, and it didn't move on.
- The same thing happened to TC-EVENTHUB-005 in an earlier run today, and that test passed in this run. The same step passed in 8 other tests.
  So it's intermittent, in the shared registration step (`registerAccount` in `pages/flows.ts`), not in TC-010's own checks.
- Likely cause TIMING: probably "Create Account" is clicked before the form is ready, or the register request is slow.
  If healing shows the register API itself fails or hangs, it's ENVIRONMENT (sandbox), not a test problem.
- Screenshot, trace, video and error context, saved for healing: `traces/TC-EVENTHUB-010-run1/`

## Notes for the reviewer
- TC-EVENTHUB-010: the test case gives no error text, so the test only checks that the error toast is shown (its Dismiss button) and that the URL stays `/login`.
  The app showed "Invalid email or password". To check that text, add it to the requirements first.
- After "Create Account" the app signs the user in and goes to `/`. The test cases still sign in again on `/login`, as written.
- On `/register` the field labels aren't linked to their inputs, so Email and Password use test-ids `register-email` and `register-password`,
  and Confirm Password uses its placeholder name "Repeat your password".
- Not part of this run: the app's API is at `https://api.eventhub.rahulshettyacademy.com/api` (from the app's "API Docs" link),
  but `.env` has `API_BASE_URL=https://eventhub.rahulshettyacademy.com/api`, which returned 404. This matters for API test cases later.

## Page objects added or changed
- Added: `pages/RegisterPage.ts`, `pages/HomePage.ts`, `pages/NavBar.ts`, `pages/flows.ts` (registerAccount, registerAndSignIn)
- Changed: `pages/LoginPage.ts` (locators updated to the ones the generator ran live, added `errorToast()` and `message()`)
- `support/messages.ts`: 6 texts with REQ-IDs. `support/data.ts`: 5 test values.
