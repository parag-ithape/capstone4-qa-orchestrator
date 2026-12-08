---
name: publish-results
description: After a finished run, and only after the user says yes, posts the results to the Jira story - one summary comment, the Excel and summary.html as attachments, and one linked bug per APP_BUG. CLAUDE.md rule 11.
argument-hint: <JIRA-KEY> [execution timestamp] [confirmed:comment,bugs]
---

Arguments: `$ARGUMENTS`. The first word is the Jira key; optional: an execution timestamp, and `confirmed:<parts>`.
`confirmed:` is only passed by `tools/orchestrate.mjs` after the person answered yes in the terminal (`comment`, `bugs`, or `comment,bugs`).
This is the only step that writes to Jira (CLAUDE.md rule 11). Never transition, edit or delete issues.

1. Run `node tools/publish-results.mjs <KEY> [timestamp]`. It prints the facts, the attachments (with a secret check),
   one draft per APP_BUG and a draft comment. If it prints `STOP:`, stop and tell the user why (not approved, already published, not a Jira key).
   If an attachment says `MISSING` or `BLOCKED`, leave that file out and say so.
2. Make the drafts ready, using only what the run files say:
   - Bugs: if `04-heal-report.md` has a "Bug drafts" section, use those drafts (a human approved them); otherwise use the script's draft.
     The summary says what is wrong (`Bug: <what the app does> instead of <what the requirement says>`), not the test's title.
     Body: story / requirement, test, environment, steps to reproduce, expected with its source, actual, evidence. If it could be the requirement
     that is wrong rather than the app, add one "Note for triage" line. For an end-to-end run, end with
     "_Raised after an end-to-end run without human approval of each phase; confirmed for filing by the QA engineer._"
   - Duplicates: for each bug, search `searchJiraIssuesUsingJql` with `project = <PROJECT> AND labels = bug AND statusCategory != Done AND text ~ "<TC-ID>"`.
     If one exists, link that one instead of creating a new bug.
   - Issue type: `listJiraProjectIssueTypesMetadata` (through `executeRead`). Use `Bug` if the project has it, otherwise `Task` with summary `Bug: ...`.
     Labels: `bug` plus the story's labels (e.g. `eventhub`, `UI` / `API`).
   - Site (`cloudId`): the site of the story's Jira URL; if unknown, `getAccessibleAtlassianResources` (one site: use it; more: stop and say so).
3. The yes / no:
   - With `confirmed:`: the person already saw the drafts in the terminal and said yes. Do only the parts it names; don't ask again.
   - Without it: show the drafts (comment and each bug) and the attachments, then ask with AskUserQuestion, two yes / no questions (default no):
     "Post the summary comment and attach the files to <KEY>?" and, if there are bugs, "Create <N> bug(s) in Jira, linked to <KEY>?".
   Nothing is written for a part that didn't get a yes. Both no: stop and say nothing was written.
4. Publish the parts that got a yes, in this order:
   1. Bugs: `createJiraIssue` for each new bug, then `createJiraIssueLink` (through `executeWrite`): `linkType: "Relates"`, `inwardIssue: <bug>`, `outwardIssue: <KEY>`.
   2. Attachments (with the comment): `uploadAttachmentToJiraIssue` (through `executeWrite`) with the absolute `filePath`; run the `uploadCommand` it returns
      in the shell, piped to a one-liner that prints only `data.id` (never print the token); then call it again with `fileId` to attach the file to the story.
   3. The comment: `addOrEditJiraIssueComment` with the draft comment. Replace each `<BUG-KEY>` with the real key; if bugs weren't created,
      write "app bug, not raised in Jira" instead.
   If a step fails, stop, say what was and wasn't written, and don't retry the writes that worked.
5. Read the story back with `getJiraIssue` (`fields: ["attachment", "issuelinks"]`) to check the attachments and links are there.
6. Record it: `node tools/publish-results.mjs record <KEY> <timestamp> '<json>'` with
   `{"story":"<KEY>","commentId":"...","attachments":[{"id":"...","file":"..."}],"bugs":[{"key":"...","test":"<TC-ID>","type":"...","link":"Relates","new":true}]}`
   (leave out what wasn't published). This stops the same run from being published twice.
7. Reply with the comment, the attachments and each bug key with its link. Stop there.
