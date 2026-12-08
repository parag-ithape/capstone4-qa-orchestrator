---
name: heal-tests
description: Phase 4. Fixes failing tests marked LOCATOR, TIMING or TEST_DATA with the Playwright healer, checks no assertion was changed, and writes 04-heal-report.md in the same execution folder.
argument-hint: <JIRA-KEY or feature> [execution timestamp]
---

Arguments: `$ARGUMENTS`. The first word is `<KEY>`; an optional second word is an execution timestamp.
Get the folder with `node tools/qa-run.mjs path execution <KEY> [timestamp]` (latest if no timestamp). Below, `<run>` means that folder.

1. Check `<run>/03-run-results.md` says `Status: APPROVED` (`APPROVED-AUTO` from an end-to-end run counts too). If not, stop and say so.
   Then run `node tools/qa-run.mjs phase healing <KEY> start`. It refuses if `03-run-results.md` isn't approved; then stop and say so.
2. Only heal rows with Likely cause LOCATOR, TIMING or TEST_DATA. Every other failure goes in the report as-is.
   Rows in the "Regression failures" table of 03 (other stories' tests) are healed the same way; `<story>` below is the story in their row.
   For this story's own tests `<story>` is `<KEY>`.
3. For each test to heal (max `maxHealAttempts` attempts from `qa.config.json`, currently 3):
   - Look in `memory/heal-memory.json` for the same error + test (module file + TC-ID). If a fix is listed with `result: fail`, don't try it again.
     If a fix is listed with `result: pass`, try that fix first and put `"from_memory": "<run of that entry>"` in this attempt's entry.
     Search only in named folders (`pages/`, `tests/`, `support/`, `config/`, `qa-runs/`, `memory/`), not the project root.
   - Copy the module file, the page objects it uses and `config/messages.config.ts` to `<run>/heal/`, named after the path with `/` replaced by `_`
     (`pages/EventsPage.ts` → `heal/pages_EventsPage.ts.before`). Failure evidence from the run is in `<run>/traces/`.
   - Use the `playwright-test-healer` agent on that one test (`npx playwright test <module file> --grep "(?=.*@<story>\b)(?=.*<TC-ID>\b)"`). A broken
     locator is fixed in the page object or `pages/flows.ts`, not in the test (one fix heals every test that uses it). The fix must still follow `AUTOMATION.md`.
   - Add an entry to `memory/heal-memory.json` for this attempt (format below), then run `node tools/check-heal-diff.mjs <KEY> <timestamp>`.
     It compares every `heal/*.before` with the current file and counts this run's attempts. If it prints FAIL, copy the `.before`
     files back and mark the row "rejected: assertion changed" (a FAIL on an `expect(` line, `messages.config.ts` or `skip`/`fixme`/`only`)
     or "rejected: attempt limit" (a FAIL under "Heal attempts"). Don't heal that test any further.
   - If a page object changed, also run the other tests that use it (`grep -rl <PageName> tests`), and they must still pass.
   - Run the healed test 3 times with `npx playwright test <module file> --grep "(?=.*@<story>\b)(?=.*<TC-ID>\b)" --repeat-each=3 --retries=0`.
     It's healed only if all 3 pass. Always use this grep: TC-IDs restart at 001 for every story, so `--grep <TC-ID>` alone matches tests of other stories.
   - Set `result` in this attempt's `memory/heal-memory.json` entry: `{"signature": "<error>|<locator>|<module file>|<TC-ID>", "run": "<KEY>/<timestamp>", "attempt": n, "fix": "<what changed>", "result": "pass|fail", "date": "<date>"}`
     (plus `"from_memory"` when the fix came from memory).
4. When all tests are done, run `node tools/check-heal-diff.mjs <KEY> <timestamp> --save-after`. It saves the current version of every
   `.before` file as `<run>/heal/<same name>.after`, then checks `.before` against `.after`. From then on the check gives the same
   answer even after other work changes the files. Paste its PASS/FAIL lines under the table in the report.
   If at least one test was healed, run this story's tests once more so the results show the state after healing:
   `PLAYWRIGHT_JSON_OUTPUT_NAME=<run>/heal/rerun.json npx playwright test --grep "@<KEY>\b" --retries=0 --reporter=list,json --output=<run>/traces/rerun`.
   Put `Rerun after heal: n passed, n failed` under the table in the report. The dashboard shows each test's result from this rerun
   (03 and results.json keep the results from before healing). Skip the rerun if nothing was healed.
5. Write `<run>/04-heal-report.md`:

   ```
   # Heal report: <KEY> (run <timestamp>)
   Status: DRAFT

   | TC-ID | Cause | Attempts | Result | What changed | Needs human? |
   |---|---|---|---|---|---|
   ```
   Show the diff for each healed test under the table. Regression failures from 03 go in their own table with the same columns,
   but its first column is called `Regression TC-ID` and has a `Story` column after it (the report tools must not mix them up with this story's tests).

   For each failure whose final cause is APP_BUG, add a bug draft under `## Bug drafts`, ready for a human to file in Jira
   (Jira stays read only: never create the issue yourself). Take every line from the test case, the requirement and the run's evidence; leave out passwords and account details:

   ```
   ### Bug: <short title: what is wrong, where>
   Story / requirement: <story> / <REQ-ID>   Test: <TC-ID> (<module file>)
   Environment: <baseUrl from run.json>, <browser from run.json>, <date>
   Steps:
   1. <steps from the test case>
   Expected: <requirement text> (source: <source of that requirement in 01-requirements.md>)
   Actual: <what happened, from the error and traces/<folder>/error-context.md>
   Evidence: traces/<folder>/test-failed-1.png, traces/<folder>/trace.zip
   ```
6. Run `node tools/qa-run.mjs phase healing <KEY> end` (records token usage, refreshes `<run>/summary.html` with the heal results).
   This also rebuilds `qa-runs/dashboard.html` and `qa-runs/share/*.json`, now with the rerun results from step 4.
   Then refresh the shared online dashboard (the owner's claude.ai Data artifact `785b4862-f6b7-4b81-853f-0607214e92fb`), only if the
   `claude-artifacts` tools are available in this session; otherwise skip it and say so in the reply:
   - `upload_asset` the three files `qa-runs/share/phases.json`, `runs.json`, `testcases.json`
   - `db_list` the `datasets` collection, then one `db_write` that `update`s `datasets/phases`, `datasets/runs`, `datasets/testcases`
     (with each one's `ifVersion`): `source.url` = the new asset url, `updated.at` = now
   - then `delete_asset` every older asset the datasets no longer point to, so data deleted locally is gone online too (owner's rule, 2026-12-03)
7. Reply with healed / not healed / app bugs (with the number of bug drafts), and the paths of 04 and `summary.html`. Stop there.
