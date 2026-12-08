---
name: analyze-story
description: Phase 1. Reads requirement files and Jira issues for a feature and writes qa-runs/<KEY>/analysis/<timestamp>/01-requirements.md for human review.
argument-hint: <feature> [files...] [Jira key or URL] [jql:"..."]
---

Arguments: `$ARGUMENTS`
The first word is the feature (the `inputs/<feature>/` folder). Anything after it is optional:
- a file path (pdf, docx, md, txt, csv, json) → copy it into `inputs/<feature>/`
- a Jira key like `EH-101` → fetch it
- a Jira URL like `https://<site>.atlassian.net/browse/EH-101` (or `...?selectedIssue=EH-101`) → take the key from it and the site as `cloudId`, then fetch it
- `jql:"..."` → fetch the matching Jira issues
- `previous:<analysis timestamp>` (only the end-to-end run passes this, when the sources changed) → read that run's `01-requirements.md`
  and keep the REQ-ID of every requirement that is still in the sources. A requirement whose wording changed keeps its REQ-ID with the
  new wording; a new statement gets the next free REQ-ID; the ID of a requirement that is gone is never reused. List gone REQ-IDs
  under Notes as `Removed since <timestamp>: REQ-...`. Without `previous:` nothing changes.

## Output folder (a new one every run, nothing is overwritten)
- `<KEY>` = the Jira key when exactly one Jira issue is given (e.g. `SCRUM-6`), otherwise the feature name.
- Run `node tools/qa-run.mjs start analysis <KEY>`. It creates `qa-runs/<KEY>/analysis/<timestamp>/` (with `sources/` and
  `run.json`), marks it as the latest, and prints the path. Below, `<out>` means that folder.
- The later phases are run with the key: `/create-testcases SCRUM-6`.

## 1. Collect the inputs
- Files: everything in `inputs/<feature>/` (including files just copied there).
- Jira: keys, URLs and JQL from the arguments, plus any lines in `inputs/<feature>/jira.txt` (one key or `jql: ...` per line).
  Fetch with the `atlassian` MCP (`getJiraIssue` for a key, `searchJiraIssuesUsingJql` for JQL).
  Read only: never create, edit, comment on or transition issues.
  Save each issue as `<out>/sources/<KEY>.md` (key, summary, description, acceptance criteria, status) so the reviewer sees what was used.
  If the Jira tools aren't connected, say "run /mcp and log in to atlassian" and carry on with the files.
- Skip test-case files here; they're used in phase 2.

## 2. Read
Run `node scripts/extract-docs.mjs <feature>` (turns PDF/DOCX into markdown in `work/<feature>/sources/`), then move that text
to the shared place: `mkdir -p qa-runs/_sources/<feature> && mv work/<feature>/sources/* qa-runs/_sources/<feature>/ && rm -rf work`.
The doc text lives once in `qa-runs/_sources/<feature>/` (shared by all stories); `<out>/sources/` only holds the Jira issues.
Read the doc text in `qa-runs/_sources/<feature>/`, the Jira issues in `<out>/sources/`, and any md/txt/csv/json notes in `inputs/<feature>/`.
If Jira issues were given, use from the docs only the parts about those issues (same story ID, e.g. EH-03, or the same feature), so the issue and the doc can be compared.
If `BASE_URL` is reachable, open the related pages with the `playwright-test` MCP browser tools and note anything that differs from the docs (source "web app").

## 3. Write `<out>/01-requirements.md`
Use `templates/01-requirements.md` (fill in `Inputs: inputs/<feature>/`):
- one row per testable statement, with its source (`file p.N` / section / Jira key / web app)
- a statement that sources disagree on goes into the Conflicts table, not into Requirements
- no questions section; for a conflict the human only picks the correct source
- fill the `UI / API check` table: one row per Jira issue. UI = yes if the issue describes screens, fields, buttons or messages.
  API = yes only if it names an endpoint, method, status code or response field. If a side is "no", say so in the Note
  (e.g. "API not described in Jira, so no API requirements"). Don't add requirements to fill a gap.

Run `node tools/qa-run.mjs phase requirements <KEY> end` (records the end time and the token usage of this phase).
Leave `Status: DRAFT`. Reply with: number of requirements, number of conflicts, and the file path. Stop there.
