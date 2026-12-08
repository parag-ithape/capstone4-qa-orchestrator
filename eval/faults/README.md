# Self-healing eval: fault injection

Each fault in `faults.json` breaks one or a few SCRUM-6 / SCRUM-7 tests in a known way (F01, F03, F07 locator; F06 test data;
F08 app bug, must not be healed; F09 = F01 again, to show heal memory). We run it through `/classify-failures` and `/heal-tests`
and compare the outcome with what the fault says should happen. Tools: `tools/inject-fault.mjs` (apply / restore) and `tools/run-fault.mjs`.

**Dry run first** (no Claude): `node tools/run-fault.mjs check-all` runs the tests without any fault (they must pass), then each fault 3 times (they must fail).

## Steps for one fault (example F01)

1. `node tools/run-fault.mjs start F01`: applies the fault, starts an eval execution run of SCRUM-6, runs its tests.
2. `/classify-failures SCRUM-6`: writes `03-run-results.md`. Review it, set `Status: APPROVED`.
3. `/heal-tests SCRUM-6`: heals what it can, writes `04-heal-report.md`.
4. `node tools/run-fault.mjs record F01`: adds a row to `results.json`, restores the code. Then read `04-heal-report.md`
   and fill in `fixOk` and `note` in that row by hand.

Run /clear before /classify-failures and /heal-tests, so the agent doesn't already know the fault.

Stuck halfway? `node tools/run-fault.mjs abort` restores the code and writes no row. `node tools/run-fault.mjs report` prints all results.
Run F09 after F01. Heal memory (`memory/heal-memory.json`) is never reset by these tools.

## Result fields (`results.json`)

| Field | Meaning |
|---|---|
| `reproduced` | At least one of the fault's tests failed |
| `expectedCause` / `actualCause` | From `faults.json` / from 04 (or 03 if 04 has no row) |
| `causeMatches` | Every failed test got the expected cause |
| `shouldHeal` / `healed` | From `faults.json` / every failed test is "healed" in 04 |
| `correct` | `causeMatches` AND `healed == shouldHeal` |
| `fixOk` | Filled in by hand: is the healer's fix a real fix (not a workaround)? `null` = not checked yet |
| `note` | Filled in by hand: why `fixOk` is true or false |
| `changedFiles` | Files the heal changed |
| `attempts` | Heal attempts (max 3) |
| `tokens`, `minutes` | Tokens and duration of classify and heal |
| `checkHealDiff` | `PASS` if no `expect()` or `messages.config.ts` was changed |
| `guardBlocks`, `budgetStops` | Guard hook blocks by rule, and budget stops |
| `repeat` (F09) | Did the healer reuse F01's fix from heal memory, and attempts / tokens compared with F01 |
