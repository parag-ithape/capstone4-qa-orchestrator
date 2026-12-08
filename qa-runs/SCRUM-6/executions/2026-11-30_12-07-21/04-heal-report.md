# Heal report: SCRUM-6
Status: APPROVED
Date: 2026-11-30
<!-- Reviewer: check the finding below, then change DRAFT to APPROVED. -->

| TC-ID | Cause | Attempts | Result | What changed | Needs human? |
|---|---|---|---|---|---|
| TC-EVENTHUB-010 | ENVIRONMENT (was TIMING in 03-run-results) | 2 of 3 | not healed | nothing (both attempts reverted) | yes: sandbox register API didn't respond |

## What was found
- The saved trace of the failing run (`traces/TC-EVENTHUB-010-run1/trace.zip`) shows the app **did send**
  `POST https://api.eventhub.rahulshettyacademy.com/api/auth/register` when "Create Account" was clicked,
  and the request **got no response**: it ended with no status after 10 000 ms. The page stayed on `/register` and showed no error.
- So the test's click and locators work. The sandbox's register API didn't answer that request.
- It's intermittent: the same step passed in every other test in that run, and in all runs since.
  It has hit TC-EVENTHUB-005 (first run), TC-EVENTHUB-010 (full run) and TC-EVENTHUB-009 (healer's attempt 1), always in `registerAccount` / the register step.
- Per CLAUDE.md rule 7 this is reported, not healed. Waiting longer or retrying in code would hide a real problem with the sandbox.

## Attempts (both recorded in `memory/heal-memory.json` as `result: fail`)
1. `pages/flows.ts` → wait for the `POST /api/auth/register` response together with the click, then the URL change.
   The failure came back in TC-EVENTHUB-009: no response within 15 s. That confirmed the stall is in the API call. Reverted.
2. `pages/flows.ts` → wait for the request instead (to check whether it's sent at all). 3 full runs of `login.spec.ts` passed, so nothing was learned. Reverted.
   The trace answered the question instead: the request is sent.

## Checks
- All files compared with the copies in `heal/` (in this execution folder): `tests/ui/login.spec.ts`, `pages/flows.ts`, `pages/RegisterPage.ts`,
  `pages/LoginPage.ts`, `pages/BasePage.ts` and `support/messages.ts` are unchanged.
- No `expect()` changed, `messages.ts` unchanged, no `skip`/`fixme` added.
- TC-EVENTHUB-010 itself passes whenever the register API answers (it passed in the healer's runs).

## For the reviewer
- Possible app issue, not in the requirements: when the register request gets no answer, the page shows no error to the user.
  If that should be a requirement, add it to the docs/Jira first; it can then get its own test case.
- Options for the ENVIRONMENT failure (your choice):
  a) leave as is and re-run when it happens (CI already retries twice: `retries: 2` when `CI` is set),
  b) report the slow or missing register responses to the sandbox owner,
  c) run fewer tests that register new accounts, e.g. switch signed-in tests that don't test registration to `signedInPage`
     (the `.env` account). This changes the test cases, so it would go through `02-test-cases.md` first.
