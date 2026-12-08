---
name: classify-failures
description: Phase 3 without generating tests. Reads the failures of an execution run that already has results (for example a fault-injection eval run) and writes 03-run-results.md with a Likely cause per failure, so /heal-tests can start.
argument-hint: <JIRA-KEY> [execution timestamp]
---

Arguments: `$ARGUMENTS`. The first word is `<KEY>`; an optional second word is an execution timestamp.
Get the folder with `node tools/qa-run.mjs path execution <KEY> [timestamp]`. Below, `<run>` means that folder.
This skill doesn't create or change tests. It only explains the failures that are already in `<run>`.

1. `<run>/results.json` must exist and `<run>/03-run-results.md` must not. If not, stop and say so.
   Never open `eval/` or `tools/inject-fault.mjs` / `tools/run-fault.mjs` (the guard hook blocks it). Search only in named folders
   (`pages/`, `tests/`, `support/`, `config/`, `qa-runs/`), not the project root.
2. For each failed test in `results.json`: read the error, the failure evidence in `<run>/traces/` (`error-context.md`, screenshot,
   `trace.zip` if needed), the test in `tests/ui|api|db/`, the page objects it uses, and the requirement the expected text comes from
   (`01-requirements.md` of the analysis named in `<run>/run.json`). Decide the Likely cause from that evidence only:
   - LOCATOR: the element exists but the locator, test id or page path in the page object doesn't match it.
   - TIMING: the step works but a wait is missing, too short, or in the wrong order.
   - TEST_DATA: the input data in `config/testData.config.ts` or the test doesn't fit the test case or the app.
   - APP_BUG: the app behaves or reads differently from the requirement (the expected text in `config/messages.config.ts` matches the requirement).
   - ENVIRONMENT: the sandbox or network failed (no response, 5xx, login service down).
   - UNKNOWN: the evidence doesn't decide it. Don't guess.
3. Write `<run>/03-run-results.md` in the same format as `/automate-tests` step 7:

   ```
   # Run results: <KEY>
   Status: DRAFT
   Run: <timestamp>   Test cases from: analysis/<timestamp>
   Date: <date>   Passed: n   Failed: n

   | TC-ID | Module file | Group | Page object | Result | Error (first line) | Likely cause |
   |---|---|---|---|---|---|---|
   ```
   One row per test in the run. Under the table, one line per failure with the evidence for its cause (file + what it shows).
4. Run `node tools/qa-run.mjs phase automation <KEY> end`.
5. Reply with the failures and their causes and the path of 03. Stop there. The human approves before healing.
