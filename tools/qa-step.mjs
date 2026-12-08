#!/usr/bin/env node
// Step-by-step run in the terminal WITH human approval (the terminal version of the slash-command flow).
// It wraps the existing gated mode of tools/orchestrate.mjs (unchanged) and only adds the approval question:
//
//   npm run qa:step -- <KEY or Jira URL> [--feature <name>] [--quiet] [--dry-run]
//
//   1. runs the next allowed phase:   node tools/orchestrate.mjs <KEY>   (claude -p "/<skill> <KEY>", same skills, hooks, gates)
//   2. shows the file to review and asks: Approve? [y/N]
//        y -> the human's answer changes "Status: DRAFT" to "Status: APPROVED" in that file, then the next phase starts
//        N -> stops; edit the file yourself (or not) and run the same command again later
//   3. when all phases are done, asks before anything goes to Jira (same preview and questions as qa:e2e, default no).
//
// It never sets APPROVED-AUTO (only the end-to-end run does) and never approves without a "y" typed by a person.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';

const args = process.argv.slice(2);
const TARGET = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--feature');
const DRY = args.includes('--dry-run');
if (!TARGET) {
  console.error('Usage: npm run qa:step -- <KEY or Jira URL> [--feature <name>] [--quiet] [--dry-run]');
  process.exit(1);
}
const FILES = { requirements: '01-requirements.md', testcases: '02-test-cases.md', automation: '03-run-results.md', healing: '04-heal-report.md' };
const PUBLISH_TOOLS = ['Read', 'Glob', 'Grep', 'Bash', 'Skill', 'mcp__atlassian__getJiraIssue', 'mcp__atlassian__searchJiraIssuesUsingJql',
  'mcp__atlassian__getAccessibleAtlassianResources', 'mcp__atlassian__discover', 'mcp__atlassian__executeRead',
  'mcp__atlassian__executeWrite', 'mcp__atlassian__createJiraIssue', 'mcp__atlassian__addOrEditJiraIssueComment'];

const ask = (q) => new Promise((resolve) => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  rl.question(q, (a) => { rl.close(); resolve(/^y(es)?$/i.test(a.trim())); });
});

/** Reads the story state from the orchestrator's own --status output (no Claude call). */
function status() {
  const r = spawnSync('node', ['tools/orchestrate.mjs', TARGET, '--status', ...args.filter((a) => a !== TARGET)], { encoding: 'utf8' });
  if (r.status !== 0) { console.error((r.stderr || r.stdout).trim()); process.exit(r.status || 1); }
  const out = r.stdout;
  const get = (re) => (out.match(re) || [])[1]?.trim() || '';
  const phases = {};
  for (const m of out.matchAll(/^\s+\d (\w+)\s+(.+)$/gm)) phases[m[1]] = m[2].trim();
  return { out, key: get(/^Story (\S+)/m), analysis: get(/^\s+analysis:\s+(\S+)/m), execution: get(/^\s+execution:\s+(qa-runs\/\S+)/m),
    next: get(/^\s+next:\s+(.+)$/m), phases };
}
const fileOf = (s, phase) => path.join(['requirements', 'testcases'].includes(phase) ? s.analysis : s.execution, FILES[phase]);

/** Asks the human to approve a DRAFT file; y changes its Status line to APPROVED. Returns true if approved. */
async function review(file) {
  console.log(`\n${'━'.repeat(78)}\nReview: ${file}\n(open it in your editor now; you can change it before answering)`);
  if (!process.stdin.isTTY) { console.log('No terminal to ask in. Set "Status: APPROVED" in the file, then run this again.'); return false; }
  if (!(await ask(`Approve ${path.basename(file)}? [y/N] `))) {
    console.log(`Not approved. Change the file if needed, then run: npm run qa:step -- ${TARGET}`);
    return false;
  }
  const text = readFileSync(file, 'utf8'); // read again: the human may have edited it while the question was open
  if (/^Status:\s*APPROVED\b/m.test(text)) { console.log('Already approved in the file.'); return true; }
  if (!/^Status:\s*DRAFT\b/m.test(text)) { console.log('No "Status: DRAFT" line found; set the status in the file yourself.'); return false; }
  writeFileSync(file, text.replace(/^Status:\s*DRAFT\b.*$/m, 'Status: APPROVED'));
  console.log(`✔ ${path.basename(file)} set to Status: APPROVED`);
  return true;
}

/** Same Jira step as the end of qa:e2e: preview, two questions (default no), then /publish-results only for the yes parts. */
async function offerPublish(s) {
  const later = `To publish later: /publish-results ${s.key} (in Claude Code) or run this command again.`;
  if (!process.stdin.isTTY || !s.execution) { console.log(later); return; }
  const r = spawnSync('node', ['tools/publish-results.mjs', s.key, path.basename(s.execution)], { encoding: 'utf8' });
  if (r.status !== 0) { console.log(`Jira publish not offered: ${(r.stdout || r.stderr).trim().split('\n')[0].replace(/^STOP:\s*/, '')}`); return; }
  const bugs = Number((r.stdout.match(/^Bugs to raise: (\d+)/m) || [])[1] || 0);
  console.log(`\n${'━'.repeat(78)}\nPublish to Jira? Nothing is written unless you answer y. What would be posted:\n\n${r.stdout.trim()}\n${'━'.repeat(78)}`);
  const comment = await ask(`Post the summary comment and attach ${s.key}.xlsx + summary.html to ${s.key}? [y/N] `);
  const bug = bugs ? await ask(`Create ${bugs} bug(s) in Jira, linked to ${s.key}? [y/N] `) : false;
  if (!comment && !bug) { console.log(`Nothing was written to Jira. ${later}`); return; }
  const parts = [comment && 'comment', bug && 'bugs'].filter(Boolean).join(',');
  const prompt = `/publish-results ${s.key} ${path.basename(s.execution)} confirmed:${parts}`;
  console.log(`▶ Publishing to Jira: ${prompt}`);
  spawnSync('claude', ['-p', prompt, '--allowedTools', ...PUBLISH_TOOLS, '--strict-mcp-config', '--mcp-config', '.mcp.json'], { stdio: 'inherit' });
}

// ---------- main loop ----------
let lastRun = '';
for (;;) {
  const s = status();
  // 1. a file waits for review -> ask the human
  const wait = Object.entries(FILES).find(([phase]) => s.phases[phase] && /^DRAFT\b/i.test(s.phases[phase]));
  if (wait && /^review /.test(s.next)) {
    if (!(await review(fileOf(s, wait[0])))) process.exit(0);
    continue;
  }
  // 2. all done -> optional approval of the heal report, then the Jira question
  if (/^nothing/.test(s.next)) {
    if (/^DRAFT\b/i.test(s.phases.healing || '')) await review(fileOf(s, 'healing'));
    console.log(`\n${s.key}: all phases are done.\n${s.out.trim()}`);
    if (!DRY) await offerPublish(s);
    process.exit(0);
  }
  // 3. run the next phase with the orchestrator's gated mode (unchanged), then loop to review its file
  const phase = (s.next.match(/^run phase \d \((\w+)\)/) || [])[1];
  if (!phase) { console.log(s.out); process.exit(0); }
  if (phase === lastRun) { console.log(`Phase ${phase} ran but its file is still missing; see the output above.`); process.exit(1); }
  lastRun = phase;
  const r = spawnSync('node', ['tools/orchestrate.mjs', ...args], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
  if (DRY) process.exit(0);
}
