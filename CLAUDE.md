# QA agent rules (keep it simple)

App: EventHub sandbox only (`BASE_URL` in `.env`). Test accounts and made-up data only.

## Phases
Each phase writes one file into a timestamped run folder under `qa-runs/<KEY>/` (`<KEY>` = Jira key, e.g. `SCRUM-6`, or the feature name).
Phases 1–2 write to `analysis/<timestamp>/`, phases 3–4 to `executions/<timestamp>/`; `tools/qa-run.mjs` creates and finds them.
Every run gets a new folder, so nothing is overwritten. A human reviews each file and changes `Status: DRAFT` to `Status: APPROVED`.
A phase only starts if the previous file is `APPROVED`. If it isn't, stop and say so.
End-to-end run without human approval: `npm run qa:e2e -- <KEY>` (`tools/orchestrate.mjs`) runs the same skills one after another. A file that passes
the script's checks gets `Status: APPROVED-AUTO` plus a warning line; it counts as approved for the next phase, but no human has reviewed it.
Only the script sets `APPROVED-AUTO`; never set it yourself. With `previous:` / `only:` arguments, keep existing test cases and tests as they are and add only missing ones.

| Phase | Command | Reads | Writes |
|---|---|---|---|
| 1 Requirements | `/analyze-story <feature> [files] [Jira key or URL]` | `inputs/<feature>/` + Jira (read only) | `01-requirements.md` |
| 2 Test cases | `/create-testcases <JIRA-KEY>` | `01-requirements.md` (+ existing test cases) | `02-test-cases.md`, `test-cases/<JIRA-KEY>.xlsx` |
| 3 Automate + run | `/automate-tests <JIRA-KEY>` | `02-test-cases.md` | `tests/ui|api|db/<module>.spec.ts`, `03-run-results.md` |
| 4 Heal | `/heal-tests <JIRA-KEY>` | `03-run-results.md` | fixed tests, `04-heal-report.md` |

Templates for the files are in `templates/`. Use them exactly.

## Rules
1. Only write what a source says. Don't invent requirements, expected results, fields or status codes.
2. Every requirement row names its source (file + page/section, Jira key, or "web app").
3. If two sources disagree, don't pick one. Put it in the Conflicts table and leave it out of the requirements.
   The human answers one thing only: which source is correct.
4. Locators: `getByRole` > `getByLabel` > `getByTestId` > CSS. No XPath.
5. No `waitForTimeout`. Use web-first assertions. Test scripts follow `AUTOMATION.md`: Page Object Model, tests grouped by module in
   `tests/ui|api|db/`, page objects in `pages/`, expected text in `config/messages.config.ts`, API paths in `config/endpoints.config.ts`, no `expect()` in page objects.
6. Every test has a `TC-ID` in its title and at least one `expect()` on the business result.
7. Healing never changes an `expect()` or `config/messages.config.ts`, and never adds `skip`/`fixme`. A real app bug is reported, not healed.
8. Max 3 heal attempts per test.
9. Don't edit `.env` or `scripts/`. Change `package.json` or `playwright.config.ts` only when the human asks. Never print passwords.
10. Use only the MCP servers in `.mcp.json`: `playwright-test` (browser + test runner, comes with `@playwright/test`) and `atlassian` (Jira).
    Never use MCP servers that exist only on one person's machine (for example `qa-requirement`, `qa-testcase`, or a personal `playwright`). PDF/DOCX are read with `scripts/extract-docs.mjs`.
11. Jira is read only. One exception, the publish step (`/publish-results <KEY>`) after a finished run and only for the parts the user answers yes to (terminal question at the end of `qa:e2e`, or asked by the skill): add one summary comment
    to the story, attach `test-cases/<KEY>.xlsx` and the run's `summary.html`, and for each APP_BUG create a Bug (a Task `Bug: ...` only if the project has no Bug type; label `bug`)
    with steps, expected (with its source) and actual, linked to the story with "Relates". Never transition, edit or delete issues.
