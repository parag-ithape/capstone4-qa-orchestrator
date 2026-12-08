// Facts and a draft for publishing a finished run to Jira (used by the /publish-results skill).
// It only reads files and prints; the Jira writes are done by Claude with the atlassian MCP after the user confirms.
//   node tools/publish-results.mjs <KEY> [execution timestamp]        print the facts, the draft comment and one draft per APP_BUG
//   node tools/publish-results.mjs record <KEY> <timestamp> '<json>'   save what was published in that run's run.json under "jira"
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { exists, readText, readJson, parseTestCases, findAutomatedTests, tableColumn, TC_ID } from './qa-data.mjs';

const [a1, a2, a3, a4] = process.argv.slice(2);
const JIRA_KEY = /^[A-Z][A-Z0-9]+-\d+$/;

if (a1 === 'record') {
  const file = path.join('qa-runs', a2 || '', 'executions', a3 || '', 'run.json');
  const run = await readJson(file);
  if (!run || !a4) { console.error("Usage: node tools/publish-results.mjs record <KEY> <timestamp> '<json>'"); process.exit(1); }
  run.jira = { published: new Date().toISOString(), confirmedBy: 'user', ...JSON.parse(a4) };
  await writeFile(file, JSON.stringify(run, null, 2) + '\n');
  console.log(`Saved under "jira" in ${file}`);
  process.exit(0);
}

const key = a1;
if (!key) { console.error('Usage: node tools/publish-results.mjs <KEY> [execution timestamp]'); process.exit(1); }
const stop = (msg) => { console.log(`STOP: ${msg}`); process.exit(3); };
if (!JIRA_KEY.test(key)) stop(`"${key}" is not a Jira key, so there is no story to publish to.`);

// The run to publish: the given one, else the latest execution that has a 03 (tests-only runs have none).
const execDir = path.join('qa-runs', key, 'executions');
const stamps = (await readdir(execDir).catch(() => [])).sort();
const withReport = [];
for (const s of stamps) if (await exists(path.join(execDir, s, '03-run-results.md'))) withReport.push(s);
const stamp = a2 || withReport.at(-1);
if (!stamp) stop(`no finished execution run for ${key} (no 03-run-results.md).`);
const run = path.join(execDir, stamp);
const runJson = await readJson(path.join(run, 'run.json'), {});
const md03 = await readText(path.join(run, '03-run-results.md'));
const md04 = await readText(path.join(run, '04-heal-report.md'));
if (!md03) stop(`${run}/03-run-results.md not found.`);

const status = (md) => (md.match(/^Status:\s*(\S+)/m) || [])[1] || '';
const approved = (s) => /^APPROVED/.test(s);
const s03 = status(md03), s04 = md04 ? status(md04) : '';
if (!approved(s03)) stop(`03-run-results.md is ${s03 || 'not approved'}; it must be APPROVED (or APPROVED-AUTO) first.`);
if (md04 && !approved(s04)) stop(`04-heal-report.md is ${s04 || 'not approved'}; it must be APPROVED (or APPROVED-AUTO) first.`);
if (runJson.jira) stop(`this run was already published on ${runJson.jira.published}: ${JSON.stringify(runJson.jira)}`);

// Requirements and test cases of the analysis this run was made from.
const analysis = path.join('qa-runs', key, 'analysis', runJson.analysis || '');
const md01 = await readText(path.join(analysis, '01-requirements.md'));
const md02 = await readText(path.join(analysis, '02-test-cases.md'));
const reqs = new Map();
for (const m of md01.matchAll(/^\|\s*(REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+)\s*\|\s*([^|]+)\|[^|]*\|[^|]*\|\s*([^|]*)\|/gm)) reqs.set(m[1], { text: m[2].trim(), source: m[3].trim() });
const conflicts = (md01.split(/^## Conflicts/m)[1] || '').split(/^## /m)[0].split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l)).length;
const cases = new Map(parseTestCases(md02).map((c) => [c.id, c]));
const story = (md01.match(/^Scope:\s*(.+)$/m) || [])[1] || key;

// Own failures: 03 table before "## Regression failures"; the cause in 04 (healer's final word) wins over 03.
const own03 = md03.split(/^## Regression failures/m)[0];
const own04 = md04.split(/^## Regression failures/m)[0];
const result03 = tableColumn(own03, 'Result'), error03 = tableColumn(own03, 'Error (first line)');
const cause03 = tableColumn(own03, 'Likely cause'), cause04 = tableColumn(own04, 'Cause'), heal04 = tableColumn(own04, 'Result');
const failures = [...result03].filter(([, r]) => /fail/i.test(r)).map(([id]) => ({
  id, title: cases.get(id)?.title || '', cause: (cause04.get(id) || cause03.get(id) || 'UNKNOWN').replace(/[`*]/g, ''),
  error: (error03.get(id) || '').replace(/`/g, ''), heal: heal04.get(id) || '',
}));
const regression = (md03.split(/^## Regression failures/m)[1] || '').split('\n').filter((l) => TC_ID.test(l.split('|')[1] || '')).length;

// Results: the rerun after healing if there is one, else the run's own result; plus the latest tests-only run after it.
const rerun = await readJson(path.join(run, 'heal', 'rerun.json'));
const res = runJson.result || {};
const history = await readText(path.join('qa-runs', key, 'history.md'));
const later = history.split('\n').filter((l) => l.includes('(tests only)') && l.split('|')[1]?.trim() > stamp).at(-1);
const auto = runJson.orchestrator?.mode === 'auto' || /APPROVED-AUTO/.test(s03 + s04);
const automated = await findAutomatedTests(key);
const files = [...new Set([...automated.values()].map((t) => t.file))];

// Attachments, with a check that no secret from .env is inside them (values are never printed).
const xlsx = path.join('test-cases', `${key}.xlsx`), html = path.join(run, 'summary.html');
const secrets = (await readText('.env')).split('\n').map((l) => l.match(/^([A-Z_]*(PASS|SECRET|TOKEN|KEY)[A-Z_]*)=(.+)$/)).filter(Boolean)
  .map((m) => ({ name: m[1], value: m[3].trim().replace(/^["']|["']$/g, '') })).filter((s) => s.value.length >= 6);
const attachments = [];
for (const f of [xlsx, html]) {
  if (!(await exists(f))) { attachments.push({ file: f, missing: true }); continue; }
  let body = await readFile(f, 'latin1');
  if (f.endsWith('.xlsx')) { const { execFileSync } = await import('node:child_process'); try { body = execFileSync('unzip', ['-p', f], { encoding: 'latin1', maxBuffer: 64e6 }); } catch {} }
  attachments.push({ file: path.resolve(f), found: secrets.filter((s) => body.includes(s.value)).map((s) => s.name) });
}

// ---- print ----
const out = [];
out.push(`# Publish facts: ${key}`, '', `Story: ${story}`, `Run: ${run} (03 ${s03}${md04 ? `, 04 ${s04}` : ', no 04'})${auto ? ' — END-TO-END RUN, not reviewed by a human' : ''}`);
out.push(`Jira project: ${key.split('-')[0]}`, '');
out.push('## Attachments');
for (const a of attachments) out.push(a.missing ? `- MISSING: ${a.file}` : a.found.length ? `- BLOCKED (contains ${a.found.join(', ')}): ${a.file}` : `- OK (no .env secret inside): ${a.file}`);
const bugs = failures.filter((f) => f.cause === 'APP_BUG');
out.push(`Bugs to raise: ${bugs.length}`, '');
out.push('## APP_BUG drafts (one Jira bug each)');
if (!bugs.length) out.push('none');
for (const b of bugs) {
  const tc = cases.get(b.id) || { steps: [], expected: [], covers: '', preconditions: '' };
  const req = reqs.get(tc.covers) || {};
  out.push('', `### ${b.id} ${b.title}`, `Summary: Bug: ${b.title}`, `Test: ${b.id} in ${automated.get(b.id)?.file || '?'}; run ${stamp}${later ? ` and ${later.split('|')[1].trim()}` : ''}`,
    `Requirement: ${tc.covers}: ${req.text || '?'}`, `Preconditions: ${tc.preconditions || 'none'}`, 'Steps:', ...tc.steps.map((s, i) => `${i + 1}. ${s}`),
    `Expected: ${tc.expected.join(' ') || req.text || '?'} (source: ${req.source || '?'})`, `Actual: ${b.error || 'see the run evidence'}`,
    `Evidence: ${run}/traces (screenshots and trace.zip), ${run}/summary.html`);
}
out.push('', '## Draft comment for the story', '');
out.push(`**QA run summary: ${story}** (${auto ? 'end-to-end run' : 'step by step, each phase approved by a human'}, ${stamp.slice(0, 10)})`, '');
if (auto) out.push('⚠ Produced by the end-to-end flow without human approval of each phase: please check the attached files.', '');
out.push(`- **Requirements:** ${reqs.size}, ${conflicts} conflict(s) between the sources`,
  `- **Test cases:** ${cases.size} (see the attached ${key}.xlsx)`,
  `- **Automated:** ${automated.size}/${cases.size} tests in ${files.map((f) => '`' + f + '`').join(', ')}`,
  `- **Result:** **${res.passed ?? '?'} passed, ${res.failed ?? '?'} failed**${rerun ? ' before healing' : ''} (run ${stamp})${later ? `; latest tests-only run ${later.split('|')[1].trim()}: ${later.split('|')[4].trim()}` : ''}`);
for (const f of failures) out.push(`- **Failed:** ${f.id} ${f.title}: ${f.cause}${f.cause === 'APP_BUG' ? ' → raised as **<BUG-KEY>** (linked)' : f.heal ? ` (${f.heal})` : ''}`);
if (!md04) out.push('- **Healing:** not needed (no locator, timing or test-data failure)');
if (regression) out.push(`- **Regression:** ${regression} failure(s) in other stories' tests, see summary.html`);
out.push('', `Attached: \`${key}.xlsx\` (test cases and results), \`summary.html\` (run summary, open it in a browser)`);
console.log(out.join('\n'));
