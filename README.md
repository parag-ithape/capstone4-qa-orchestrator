# EventHub QA agents

A simple daily QA flow: inputs → requirements → test cases → automated tests → healing.
Every phase writes one markdown file. There are two ways to run it, using the same skills and agents:

| | Step by step (default) | End to end |
|---|---|---|
| Start | `/analyze-story` → `/create-testcases` → `/automate-tests` → `/heal-tests` | `npm run qa:e2e -- SCRUM-9` |
| Approval | A person reviews each file and sets `Status: APPROVED` | The script checks each file and sets `Status: APPROVED-AUTO` |
| Use for | New stories, anything that will be relied on | Demos, re-runs of known stories, CI later |

End-to-end output is clearly marked everywhere as **"produced without human approval, please check the outputs"**.

## Architecture
Claude Code is the orchestrator: each phase command (`.claude/skills/`) routes work to a specialised agent or tool, and a human
approves each phase's file before the next phase can start. `tools/orchestrate.mjs` can also run the same phase commands one after
another without stopping (`npm run qa:e2e`); then the script's checks take the place of the human review (see section B below).

```mermaid
flowchart LR
  IN["inputs/ + Jira"] --> P1["1 /analyze-story"]
  P1 --> R1{{"Reviewer: human approves 01"}}
  R1 --> P2["2 /create-testcases<br/>Planner agent"]
  P2 --> R2{{"Reviewer: human approves 02"}}
  R2 --> P3["3 /automate-tests<br/>Generator agent"]
  P3 --> V3["Validator: check-rules, tsc, Playwright run"]
  V3 --> R3{{"Reviewer: human approves 03"}}
  R3 --> P4["4 /heal-tests<br/>Healer agent + memory"]
  P4 --> V4["Validator: 3x re-run, check-heal-diff"]
  V4 --> R4{{"Reviewer: human approves 04"}}
  G["Guard hooks: files, budget, eval leak"] -.-> P1 & P2 & P3 & P4
```

| Role | What does it | Where |
|---|---|---|
| Planner | Turns requirements into test cases, exploring only the pages they touch | `playwright-test-planner` agent, called by `/create-testcases` |
| Generator | Writes UI tests against the live app; the orchestrator writes API tests with the `api` fixture | `playwright-test-generator` agent, called by `/automate-tests` |
| Validator | Checks generated and healed code: rules, types, a real run, 3 passing re-runs, no changed assertion | `scripts/check-rules.mjs`, `tsc`, Playwright, `tools/check-heal-diff.mjs` |
| Reviewer | Approves each phase's file; the next phase is refused until it says `Status: APPROVED` | human, enforced by `tools/qa-run.mjs` |
| Orchestrator (end to end) | Runs phases 1–4 one after another, checks each output, sets `APPROVED-AUTO`, adds only what's missing on re-runs | `tools/orchestrate.mjs`, `npm run qa:e2e` |
| Healer | Fixes LOCATOR / TIMING / TEST_DATA failures in page objects, skips fixes that failed before | `playwright-test-healer` agent + `memory/heal-memory.json`, called by `/heal-tests` |

Guardrails apply to every agent: `tools/guard-files.mjs` (protected files, frozen assertions while healing, eval answers hidden) and
`tools/guard-budget.mjs` (token and time limit per phase from `qa.config.json`). Tracing: every run folder keeps `run.json` (phase start/end,
tokens), `guardrails.jsonl` (blocked calls), Playwright traces and `summary.html`.

## Setup (once)
```bash
npm install
npx playwright install
cp .env.example .env    # set BASE_URL and test account
```
The Playwright planner/generator/healer agents are already installed in `.claude/agents/` (`npx playwright init-agents --loop=claude`).

MCP servers are shared through `.mcp.json`, so everyone gets the same ones; nothing else to install:
- `playwright-test`: Playwright's own MCP (browser + test runner), started with `npx playwright run-test-mcp-server` from `@playwright/test`
- `atlassian`: Jira (read only). Run `/mcp` once and log in.

When Claude Code asks to approve the project's MCP servers, approve both. Personal MCP servers on your machine are not used by this flow.

## How to run

### A. Step by step with human approval (example: SCRUM-8)
Each phase writes one file and stops. You review it and change `Status: DRAFT` to `Status: APPROVED`; only then does the next command run.

**0. Get ready (each new story)**
```bash
cd capstone4-qa-orchestrator
ls inputs/eventhub/          # your requirement doc(s) are here (PDF/DOCX/MD)
claude                       # start Claude Code in the project folder
```
In Claude: type `/clear` for a fresh session (fewer tokens), and `/mcp` once to check `atlassian` and `playwright-test` are connected.

> **Note:** before using the `playwright-test` MCP browser directly, set it up with `tests/seed.spec.ts` (the `planner_setup_page` tool);
> otherwise pages won't open ("Must setup test before interacting with the page"). The phase skills and Playwright agents do this themselves.

**1. Requirements** (Jira story + requirement doc → requirements)
```
/analyze-story eventhub https://pratjadhav01temp01.atlassian.net/browse/SCRUM-8
```
Review `qa-runs/SCRUM-8/analysis/<time>/01-requirements.md`: check the rows and their sources, fill in "Correct source" for each conflict,
then set `Status: APPROVED`. (`eventhub` is the `inputs/` folder with the doc; the Jira key can also be given without the URL: `SCRUM-8`.)

**2. Test cases**
```
/create-testcases SCRUM-8
```
Review `qa-runs/SCRUM-8/analysis/<time>/02-test-cases.md` (Excel copy: `test-cases/SCRUM-8.xlsx`). Edit or remove test cases in the .md
file, check the Coverage table, then set `Status: APPROVED`.

**3. Automate + run**
```
/automate-tests SCRUM-8
```
Tests are added to the module files (`tests/ui/login.spec.ts`, ...) tagged `@SCRUM-8`, then run. The other stories' tests are
then run once too (regression), because the new story may have changed shared page objects. Review
`qa-runs/SCRUM-8/executions/<time>/03-run-results.md` and `summary.html`: check each failure's Likely cause (LOCATOR, TIMING and
TEST_DATA get healed; APP_BUG, ENVIRONMENT and UNKNOWN don't), including the "Regression failures" table, then set `Status: APPROVED`.

**4. Heal** (only if something failed, including app bugs: the heal report holds the bug drafts)
```
/heal-tests SCRUM-8
```
Review `qa-runs/SCRUM-8/executions/<time>/04-heal-report.md`: read each fix's diff (never an `expect()` change), agree with what was
reported instead of healed, then set `Status: APPROVED`. For each real app bug, copy its "Bug drafts" entry into Jira yourself
(the agents only read Jira). The story is done.

**5. Look at the results**
```bash
npm run dashboard            # then open qa-runs/dashboard.html
npm run usage -- SCRUM-8     # tokens per phase
```
For the online dashboard, ask Claude: "update the shared dashboard".

Tips: commands use the latest run; add a timestamp for an older one (`/heal-tests SCRUM-8 2026-12-01_10-00-00`). Running a command
again makes a new timestamped folder, so nothing is overwritten. Small fixes: edit the file before approving instead of re-running.

### B. End to end without human approval (`npm run qa:e2e`)
One command runs all phases with the same skills and agents, without stopping for a review:
```bash
npm run qa:e2e -- SCRUM-9                                                        # Jira key
npm run qa:e2e -- https://pratjadhav01temp01.atlassian.net/jira/browse/SCRUM-9   # or the Jira URL
npm run qa:e2e -- SCRUM-9 --dry-run                                              # show what it would do, change nothing
```
Options work with or without `--` (`npm run qa:e2e SCRUM-9 --dry-run` is the same).
```bash
node tools/orchestrate.mjs SCRUM-9 --status                                      # where the story is (no Claude)
```
- **Live progress in the terminal.** Every line has the time and the time since the start. You see each phase start and finish
  (duration, tool calls, cost), every tool call Claude makes (`Bash: Run SCRUM-12 tests`, `Write tests/api/auth.spec.ts`, `Jira getJiraIssue: SCRUM-12`),
  the calls made by the Playwright agents (indented with `↳ playwright-test-planner:`), short notes from Claude (💬), and a
  "still working" line when nothing has happened for a minute (for example during a long Playwright run). Add `--quiet` for phase lines only.
  Everything is also saved to `qa-runs/<KEY>/orchestrate.log`. Exit code: 0 done, 1 error or failing tests on a tests-only re-run, 3 stopped for a person.
- **Checks instead of a person.** After each phase the script checks the file: no open conflicts, every requirement has a test case,
  every test case has Covers / Preconditions / Expected Results, every test case has exactly one test, no duplicate TC-ID or test title,
  and the heal check passes. A file that passes gets `Status: APPROVED-AUTO`. Phase 4 runs only if 03 has LOCATOR / TIMING / TEST_DATA failures.
- **It stops for a person** (exit code 3) on: a conflict between sources, a failed check, a changed or removed requirement,
  a budget stop, or a failed heal check. Fix or review the file it names, then run the command again; it continues from there.
- **No duplicates on re-runs.** It compares the Jira issue and `inputs/<feature>/` with the last finished run (`qa-runs/<KEY>/orchestrate.json`):
  | Situation | What it does |
  |---|---|
  | Nothing changed, every test case has a test | No Claude: only re-runs the story's tests (`tools/run-tests.mjs`) |
  | Nothing changed, some tests missing | Phase 3 for the missing test cases only |
  | Jira or docs changed | Phase 1 again with the same REQ-IDs; only **new** requirements get new test cases and tests; existing ones stay unchanged |
  | A requirement changed or was removed | Stops: updating it would change an `expect()`, which only a person decides |
- **Clearly marked as not reviewed**: the phase files (`Status: APPROVED-AUTO` and "⚠ AUTO RUN: produced end to end without human approval.
  Please check the outputs."), `run.json` (`orchestrator.mode: "auto"`), `summary.html` (yellow box), the Excel Summary tab ("Review needed"),
  the dashboard ("⚠ Auto run, please check") and the terminal (list of files to check at the end).
- Same guardrails as step by step: hooks, budgets, read-only Jira, only the MCP servers in `.mcp.json`. Claude runs headless (`claude -p`)
  with a fixed list of allowed tools. Run `/mcp` and log in to Atlassian once first.
- To turn an auto run into a reviewed one: read the files and change `APPROVED-AUTO` to `APPROVED`.

You can also run the gated mode from the terminal: `node tools/orchestrate.mjs SCRUM-9` runs the next phase and stops for review (same as A).

### C. Only run the automated tests (no Claude, no phases)
Tests that already exist can be run any time from a normal terminal:

| What | Command |
|---|---|
| One story, **with reports** (new run folder, summary.html, Excel and dashboard updated) | `npm run qa:run -- SCRUM-6` |
| Same, and watch the browser | `npm run qa:run -- SCRUM-6 --headed` |
| One story, quick (no run folder) | `npm run test:story -- "@SCRUM-6\b"` |
| One module | `npx playwright test tests/ui/login.spec.ts` |
| One test case (TC-IDs restart per story, so add the story tag) | `npx playwright test --grep "(?=.*@SCRUM-8\b)(?=.*TC-EVENTHUB-010)"` |
| Smoke tests (core happy path per story, ~9 tests) | `npm run test:smoke` |
| All UI / all API tests | `npm run test:ui` / `npm run test:api` |
| Everything | `npm test` |
| Open the last Playwright report | `npm run report` |

`npm run qa:run` keeps its results in `qa-runs/<KEY>/executions/<time>/` (marked "tests only" in `history.md`) and updates
`test-cases/<KEY>.xlsx` (Last Automated Result) and the dashboard. It doesn't replace the reviewed run of phases 3–4, and it needs no approval.

### D. You already have manual test cases (skip phase 1)
Put the file (`.csv`, `.xlsx` or `.md`) in `inputs/<KEY>/`, then run `/create-testcases <KEY>`: it converts them to the template
(`Origin: existing:<file>`). Approve `02-test-cases.md`, then continue with `/automate-tests <KEY>`.

### E. Publish the results to Jira (`/publish-results`)
After a finished run (03, and 04 if there is one, `APPROVED` or `APPROVED-AUTO`), in Claude Code:
```
/publish-results SCRUM-9            # latest finished run; add a timestamp for another one
```
It shows you the drafts first and asks two yes / no questions: post the summary comment (with the attachments)? create the bugs?
Nothing is written for a part you answer no to. For a yes, on the story:
- **one comment**: requirements, test cases, pass / fail, each failure and its cause (with the auto-run warning for an end-to-end run)
- **two attachments**: `test-cases/<KEY>.xlsx` and the run's `summary.html` (checked first that no `.env` secret is inside)
- **one bug per APP_BUG**: steps, expected with its source, actual; linked to the story with "Relates". It uses the bug drafts from
  `04-heal-report.md` when there are some. If the project has no Bug type it creates a Task `Bug: ...` with label `bug`. An open bug for the same
  TC-ID is linked instead of created again.

What was published is saved in the run's `run.json` under `jira`, so the same run can't be published twice. It never changes the story's status,
never edits or deletes issues (CLAUDE.md rule 11). `node tools/publish-results.mjs <KEY>` prints the same facts and drafts without Claude.
At the end of a finished end-to-end run (`npm run qa:e2e`), the terminal asks the same two questions (default no):
```
Post the summary comment and attach SCRUM-12.xlsx + summary.html to SCRUM-12? [y/N]
Create 1 bug(s) in Jira, linked to SCRUM-12? [y/N]
```
It prints what would be posted first. Only a `y` publishes; anything else writes nothing, and you can run `/publish-results <KEY>` later.
Add `--no-publish` to skip the questions; with no terminal (e.g. CI) they are skipped too.

### Inputs and Jira
- Requirement docs go in `inputs/<feature>/` (`.pdf`, `.docx`, `.md`); a file path can also be passed to `/analyze-story` and is copied there.
- Jira: a URL or key in the command, several keys, `jql:"project = SCRUM"`, or a `jira.txt` in the inputs folder (one key or `jql: ...` per line).
- Jira is read only, through the Atlassian MCP (`.mcp.json`), except `/publish-results` after you confirm (section E). Use only your own or a sandbox Jira site, never client Jira.

## Where things go
With one Jira story, its documents go in a folder named after the Jira key (`qa-runs/SCRUM-6/`). Its tests go into the module files
(`tests/ui/login.spec.ts`, ...), tagged `@SCRUM-6`. With no story or several, the folder is the feature name (`qa-runs/eventhub/`).

**Every run gets its own timestamped folder**, so running SCRUM-6 twice never overwrites anything:
```
qa-runs/SCRUM-6/
  analysis/2026-11-30_10-47-52/     01-requirements.md, 02-test-cases.md, sources/, run.json
  executions/2026-11-30_12-07-21/   03-run-results.md, 04-heal-report.md, report/, traces/, results.json, run.json
  LATEST.json                       the current analysis and execution
  orchestrate.log                   live log of every end-to-end run (phases, tool calls, checks)
  orchestrate.json                  fingerprint of the sources after the last end-to-end run (to detect changes)
  history.md                        one line per run, with pass/fail
```
**Reports after every test run** (made automatically by `/automate-tests`):
- `executions/<time>/summary.html`: one page to show anyone: Jira story, result tiles, by module and valid/invalid, failures with
  screenshots, requirement → test case → result table, and the trend over runs. Opens in any browser, no internet needed.
- `executions/<time>/report/`: the full Playwright report (open with `npx playwright show-report <that folder>`).
- `executions/<time>/junit.xml`: standard results file for CI tools (GitHub Actions, Jenkins).
- `test-cases/<KEY>.xlsx`: Last Automated Result and Last Run columns, plus automated counts and pass rate on the Summary tab.
- **Token usage** per phase (Claude calls, input, cache read, output): in `summary.html`, the Excel Summary tab, `run.json`,
  and `npm run usage -- SCRUM-6`. Counted from Claude Code's local logs (token numbers only, never the text) between each
  phase's start and end. Tip: start each story in a fresh session (`/clear`); long sessions re-read more context.

**Dashboard of all stories** (for reviews, e.g. with a mentor):
- `qa-runs/dashboard.html`: every story's 4 phases with review status ("⚠ Auto run, please check" for end-to-end output), results, time, healing and tokens. Rebuilt automatically at the
  end of every phase (`npm run dashboard` to rebuild by hand). Opens in any browser.
- Online copy (private claude.ai page, share it from its Share menu): https://claude.ai/artifact/Fs1FQHHQ54cyaP8FZLu3Fx
  It shows the same numbers from `qa-runs/share/*.json`. After new runs, ask Claude to "update the shared dashboard" (it re-uploads those files).

Commands always use the latest run. For an older one, add its timestamp: `/heal-tests SCRUM-6 2026-11-30_12-07-21`.
`run.json` records who ran it, when, the app URL, browser and Playwright version, and which analysis an execution used.

## Guardrails and eval
Two hooks in `.claude/settings.json` run before every tool call. A blocked call is logged to the run's `guardrails.jsonl`.
- `tools/guard-files.mjs` blocks: edits to `.env`, `scripts/`, `package.json` and `playwright.config.ts`. While healing, it also blocks
  any change to `config/messages.config.ts`, any `expect(` line, and any added `test.skip`. During a fault-eval run it blocks reading `eval/faults/` (so the agent can't see the answer).
- `tools/guard-budget.mjs` stops a phase that goes over its token or time limit. The limits for each phase live in `qa.config.json`.
- `tools/qa-run.mjs` enforces the human gate: a phase won't start unless the previous file says `Status: APPROVED`
  (or `APPROVED-AUTO`, which only `tools/orchestrate.mjs` sets after its checks pass).
- `node tools/check-heal-diff.mjs SCRUM-7` checks a finished heal: no `expect()` or `config/messages.config.ts` change, max 3 attempts.

Proof the guards work: `node eval/guardrail-tests/run-cases.mjs`. Results, accuracy, cost and failure modes: [eval/EVALUATION-REPORT.md](eval/EVALUATION-REPORT.md).
Self-healing eval: 6 injected faults. To run one, see [eval/faults/README.md](eval/faults/README.md):
`node tools/run-fault.mjs start F01` → `/clear` → `/classify-failures SCRUM-6` → `/heal-tests SCRUM-6` → `node tools/run-fault.mjs record F01`.

## Folders
```
inputs/<feature>/     what you give it
qa-runs/<KEY>/        what it gives back for one story, one timestamped folder per run (see above)
qa-runs/_sources/     text extracted from the requirement docs, shared by all stories
templates/            the fixed format for phases 1 and 2
test-cases/           manual test case sheets, one Excel file per Jira story (SCRUM-6.xlsx): Test Cases + Summary tabs
tools/                orchestrate.mjs (npm run qa:e2e, end to end), qa-run.mjs (run folders), run-tests.mjs (npm run qa:run), export-test-cases.mjs (Excel), run-summary.mjs (summary.html),
                      token-usage.mjs (tokens per phase), dashboard.mjs (dashboard of all stories), publish-results.mjs (Jira publish facts), qa-data.mjs (shared readers)
pages/                page objects: BasePage + one class per page, NavBar, flows (all locators live here)
config/               env.config.ts (.env values), endpoints.config.ts (API paths), messages.config.ts (expected text), testData.config.ts (test data)
support/              fixtures.ts (user, api, authApi, signedInPage)
tests/ui/             browser tests, one file per module: login.spec.ts, register.spec.ts, navigation.spec.ts, ...
tests/api/            API tests, one file per module
tests/db/             database checks, if any
.auth/                saved login session, created by the tests (not committed)
.github/workflows/    manual CI run (playwright.yml)
memory/heal-memory.json   past fixes, so the healer doesn't repeat a failed one
.claude/skills/       the 4 phase commands, /classify-failures and /publish-results
.claude/agents/       Playwright planner, generator, healer
CLAUDE.md             rules all agents follow
eval/                 self-healing fault eval, guardrail tests, EVALUATION-REPORT.md
reference/            the playwright-pom-framework blueprint this framework was adapted from
```

`npm run check` runs the quick rule check on generated tests. Run tests with `npm test` (all), `npm run test:story -- "@SCRUM-6\b"` (one story), `npx playwright test tests/ui/login.spec.ts` (one module),
`npm run test:smoke`, `test:ui`, `test:api`, `test:headed`; open the report with `npm run report`. `inputs/eventhub/` has the EventHub requirement doc.
