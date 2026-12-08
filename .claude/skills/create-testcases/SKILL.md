---
name: create-testcases
description: Phase 2. Turns approved requirements and any existing test cases into qa-runs/<KEY>/analysis/<timestamp>/02-test-cases.md and test-cases/<KEY>.xlsx using the Playwright planner.
argument-hint: <JIRA-KEY or feature> [analysis timestamp]
---

Arguments: `$ARGUMENTS`. The first word is `<KEY>` (a Jira key like `SCRUM-6`, or a feature name); an optional second word is an
analysis timestamp. Get the folder with `node tools/qa-run.mjs path analysis <KEY> [timestamp]` (latest if no timestamp).
Below, `<run>` means that folder.
Optional `previous:<analysis timestamp>` (only the end-to-end run passes this): copy every test case from that run's `02-test-cases.md`
unchanged (same TC-ID, title, steps, expected results) when the REQ-ID it covers is still in the requirements, with `Origin: previous:<timestamp>`.
Add new test cases only for REQ-IDs that have none; new TC-IDs continue after the highest one. Never add a test case that repeats an existing one.

1. Check `<run>/01-requirements.md` says `Status: APPROVED` (`APPROVED-AUTO` from an end-to-end run counts too). If not, stop and say so.
   Exception: if there is no analysis run yet but `inputs/<KEY>/` has existing test cases, start one
   (`node tools/qa-run.mjs start analysis <KEY>`) and go on with those only.
   The inputs folder is the one on the `Inputs:` line of `01-requirements.md` (or `inputs/<KEY>/` if there's none).
   Then run `node tools/qa-run.mjs phase testcases <KEY> start`. It refuses if `01-requirements.md` isn't approved; then stop and say so.
2. Build the requirement list: the Requirements table, plus each conflict that has an answer (use the chosen source's text).
   Conflicts with no answer are listed under "Not covered".
3. Existing test cases: if the inputs folder has test-case files (csv, xlsx, md, ...), convert each one into the
   template format with `Origin: existing:<file>` and link it to a REQ-ID. Keep their steps and expected results as written.
4. Use the `playwright-test-planner` agent for the rest. Give it the requirement list, the already-converted test cases and
   `templates/02-test-cases.md`, and tell it to:
   - explore the app only for the pages these requirements touch
   - add test cases only for requirements not already covered
   - take expected results from the requirements, not from what the app currently does
   - save the plan as `<run>/02-test-cases.md` in the template format
5. Check that every test case has a TC-ID and a `Covers:` REQ-ID, and fill in the Coverage table.
   Each test case also gets a `**Preconditions:**` line (from the requirements, or "none").
6. Run `node tools/qa-run.mjs phase testcases <KEY> end`. It records the end time and token usage, and writes
   `test-cases/<KEY>.xlsx` from the latest analysis (same as `npm run export:testcases -- <KEY>`): a "Test Cases" sheet (one row per
   test case, with steps, expected result, and yellow columns for manual execution) and a "Summary" sheet (counts by priority,
   type, scenario, module, status, and requirement coverage). If it fails because `exceljs` is missing, say
   "run: npm install" and carry on; the markdown file is still the one to review.
7. Leave `Status: DRAFT`. Reply with: number of test cases (new / existing), anything not covered, and both file paths (.md and .xlsx). Stop there.
