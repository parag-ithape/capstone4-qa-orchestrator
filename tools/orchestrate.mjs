#!/usr/bin/env node
// Orchestrator: runs the 4 QA phases for one story with the existing skills (claude -p "/<skill> <KEY>").
// The skills, hooks (tools/guard-*.mjs), budgets (qa.config.json) and the tools/qa-run.mjs gates all still apply.
//
// Usage:
//   npm run qa:e2e -- <KEY or Jira URL>                       end to end, no human gates (= node tools/orchestrate.mjs --auto <KEY>)
//   node tools/orchestrate.mjs <KEY> --status                 where the story is; no Claude calls
//   node tools/orchestrate.mjs <KEY> --heal-failed            run the story's existing tests; failures -> /classify-failures -> /heal-tests
//                                                            (no human gates, APPROVED-AUTO; used by tools/smoke-heal.mjs)
//   node tools/orchestrate.mjs <KEY>                          gated: run the next allowed phase, then stop for human review
//   options: --feature <name>  inputs/<name>/ for phase 1 (default: from 01-requirements.md, or the only folder in inputs/)
//            --dry-run         print what would run; no Claude calls, no file changes
//            --quiet           only phase start/end lines
//            --no-publish      don't ask about Jira at the end
//
// The step-by-step flow (slash commands, or gated mode here) is unchanged: a human sets "Status: APPROVED".
//
// End-to-end (--auto):
//   - After each phase the output is checked. If the checks pass the file gets "Status: APPROVED-AUTO" and a warning line
//     ("AUTO RUN ... Please check the outputs"), and run.json gets orchestrator.mode = "auto". qa-run.mjs accepts APPROVED-AUTO
//     (it starts with APPROVED); the dashboard, summary.html and the Excel file show the warning.
//   - No duplicates: test cases and tests that already exist for the story are kept as they are; only missing ones are added
//     (create-testcases previous:<ts>, automate-tests only:<TC-IDs>). The script checks it: every test case has exactly one test (or a row in 03 naming the existing test that covers it; logged, not a stop),
//     no TC-ID twice, no two tests with the same title in one module file, and kept test cases are unchanged.
//   - Re-run of a finished story: compares the Jira issue and inputs/<feature>/ with the fingerprint of the last finished run
//     (qa-runs/<KEY>/orchestrate.json).
//       unchanged, nothing missing -> re-runs the story's tests; if any fail: classify + heal (same as --heal-failed)
//       unchanged, tests missing   -> phase 3 for the missing test cases only
//       changed                    -> phase 1 again (same REQ-IDs kept); only NEW requirements get test cases and tests.
//                                     A changed or removed requirement stops the run for a human (it would change an expect()).
//   - At the end of a finished run it prints what would go to Jira and asks two questions in the terminal (default no):
//     post the summary comment + attachments? create the bugs? Only a yes runs /publish-results (CLAUDE.md rule 11).
//   - Stops for a human (exit 3) on: open conflicts, failed checks, a changed/removed requirement, a budget stop, a failed heal check.
//
// Exit codes: 0 done (or waiting for review in gated mode), 1 error, 3 stopped for a human.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { readText, readJson, parseTestCases, parseRequirements, TC_ID } from './qa-data.mjs';

// ---------- arguments ----------
const argv = process.argv.slice(2);
// `npm run qa:e2e SCRUM-12 --dry-run` (without `--`) keeps the options for npm itself and only sets npm_config_<name>,
// so those are read too. Without this, --dry-run was silently dropped and the phases really ran.
const npmEnv = (name) => process.env[`npm_config_${name.replace(/^--/, '').replace(/-/g, '_')}`];
const flag = (name) => argv.includes(name) || npmEnv(name) === 'true';
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : (npmEnv(name) && npmEnv(name) !== 'true' ? npmEnv(name) : undefined); };
const TARGET = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--feature');
const AUTO = flag('--auto');
const DRY = flag('--dry-run');
const QUIET = flag('--quiet'); // only phase start/end lines, no live tool calls
if (!TARGET) {
  console.error('Usage: npm run qa:e2e -- <KEY or Jira URL> [--dry-run]\n'
    + '       node tools/orchestrate.mjs <KEY> [--status | --auto] [--feature <name>] [--dry-run]');
  process.exit(1);
}
// A Jira URL (…/browse/SCRUM-9 or …?selectedIssue=SCRUM-9) gives the key; the URL itself is passed to phase 1 (site = cloudId).
const IS_URL = /^https?:\/\//.test(TARGET);
const KEY = IS_URL ? (TARGET.match(/selectedIssue=([A-Z][A-Z0-9]+-\d+)/) || TARGET.match(/\/browse\/([A-Z][A-Z0-9]+-\d+)/) || [])[1] : TARGET;
if (!KEY) { console.error(`No Jira key found in ${TARGET}`); process.exit(1); }
const IS_JIRA = /^[A-Z][A-Z0-9]+-\d+$/.test(KEY);
const storyDir = path.join('qa-runs', KEY);
const fingerprintFile = path.join(storyDir, 'orchestrate.json');

const AUTO_STATUS = 'APPROVED-AUTO';
const AUTO_BANNER = '> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.';

const PHASES = {
  requirements: { n: 1, skill: 'analyze-story', file: '01-requirements.md', kind: 'analysis' },
  testcases: { n: 2, skill: 'create-testcases', file: '02-test-cases.md', kind: 'analysis' },
  automation: { n: 3, skill: 'automate-tests', file: '03-run-results.md', kind: 'execution' },
  healing: { n: 4, skill: 'heal-tests', file: '04-heal-report.md', kind: 'execution' },
};

// Tools a phase may use without a person approving each call. Only the MCP servers in .mcp.json are loaded
// (--strict-mcp-config), Jira is read-only, and the PreToolUse hooks still check every call.
const JIRA_READ = ['mcp__atlassian__getJiraIssue', 'mcp__atlassian__searchJiraIssuesUsingJql', 'mcp__atlassian__getAccessibleAtlassianResources'];
const PHASE_TOOLS = ['Read', 'Write', 'Edit', 'MultiEdit', 'Glob', 'Grep', 'LS', 'Bash', 'Task', 'Agent', 'Skill', 'TodoWrite',
  'mcp__playwright-test', ...JIRA_READ];
// Publishing to Jira (only after the person answers yes in the terminal): create, comment, upload and link. Nothing that deletes,
// transitions or edits an issue (no executeDestructive, editJiraIssue or transitionJiraIssue). CLAUDE.md rule 11.
const PUBLISH_TOOLS = ['Read', 'Glob', 'Grep', 'Bash', 'Skill', ...JIRA_READ, 'mcp__atlassian__discover', 'mcp__atlassian__executeRead',
  'mcp__atlassian__executeWrite', 'mcp__atlassian__createJiraIssue', 'mcp__atlassian__addOrEditJiraIssueComment'];

// ---------- helpers ----------
// Everything printed is also appended to qa-runs/<KEY>/orchestrate.log (not in a dry run).
const LOG_FILE = path.join(storyDir, 'orchestrate.log');
const runStart = Date.now();
const pad2 = (n) => String(n).padStart(2, '0');
const clock = () => { const d = new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; };
const dur = (ms) => { const sec = Math.round(ms / 1000); return sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m${pad2(sec % 60)}s`; };
const stamp = () => `[${clock()} +${dur(Date.now() - runStart)}]`;
const log = (msg = '') => {
  console.log(msg);
  if (DRY) return;
  try { mkdirSync(storyDir, { recursive: true }); appendFileSync(LOG_FILE, msg + '\n'); } catch { /* logging must never stop a run */ }
};
const step = (msg) => log(`${stamp()} ${msg}`);
const stopForHuman = (msg) => { log(''); step(`■ STOPPED for a human: ${msg}`); process.exit(3); };
const fail = (msg) => { console.error(`\nERROR: ${msg}`); process.exit(1); };
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const norm = (text) => String(text).replace(/\s+/g, ' ').trim();
const statusOf = (md) => (md.match(/^Status:\s*(.+)$/m) || [])[1]?.trim() || '';
const isApproved = (md) => /^APPROVED\b/i.test(statusOf(md));
const node = (args) => execFileSync('node', args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const latestDir = (kind) => { try { return node(['tools/qa-run.mjs', 'path', kind, KEY]); } catch { return ''; } };

// ---------- where is the story? ----------
async function readState() {
  const s = { analysis: latestDir('analysis'), execution: '', files: {} };
  if (s.analysis) {
    s.files.requirements = await readText(path.join(s.analysis, PHASES.requirements.file));
    s.files.testcases = await readText(path.join(s.analysis, PHASES.testcases.file));
    // The execution only counts if it was made from this analysis (not a tests-only or eval run).
    const exec = latestDir('execution');
    const run = exec ? await readJson(path.join(exec, 'run.json'), {}) : {};
    if (exec && run.analysis === path.basename(s.analysis) && !run.mode && !run.eval) {
      s.execution = exec;
      s.result = run.result;
      s.files.automation = await readText(path.join(exec, PHASES.automation.file));
      s.files.healing = await readText(path.join(exec, PHASES.healing.file));
    }
  }
  return s;
}

/** Healable failures in 03 (this story's table and the regression table). */
// 03 has two tables: this story's tests (with a Result column) and "Regression failures" (other stories' tests, every row
// failed, no Result column). Failures are counted by the Likely cause in each row.
function failureRows(md, causes, which = 'all') {
  const [own, regression = ''] = (md || '').split(/^## Regression failures/m);
  const rows = (text, needFail) => text.split('\n').filter((l) => /^\|/.test(l) && TC_ID.test(l) && (!needFail || /\bfail/i.test(l)) && causes.test(l));
  return [...(which !== 'regression' ? rows(own, true) : []), ...(which !== 'own' ? rows(regression, false) : [])];
}
const HEALABLE = /\b(LOCATOR|TIMING|TEST_DATA)\b/;
const NOT_HEALABLE = /\b(APP_BUG|ENVIRONMENT|UNKNOWN)\b/;
// End to end heals only when this story's own tests need it; other stories' tests were reviewed by a person,
// so their healable regression failures are listed for a human instead (/heal-tests <KEY>).
const healableRows = (md) => failureRows(md, HEALABLE, AUTO ? 'own' : 'all');

/** Next step: { phase } to run, { wait: phase } for review, or { done: true }. */
function nextStep(s) {
  const f = s.files;
  if (!s.analysis || !f.requirements) return { phase: 'requirements' };
  if (!isApproved(f.requirements)) return { wait: 'requirements' };
  if (!f.testcases) return { phase: 'testcases' };
  if (!isApproved(f.testcases)) return { wait: 'testcases' };
  if (!s.execution || !f.automation) return { phase: 'automation' };
  if (!isApproved(f.automation)) return { wait: 'automation' };
  if (!healableRows(f.automation).length) return { done: true };
  if (!f.healing) return { phase: 'healing' };
  return { done: true };
}

function printStatus(s) {
  log(`Story ${KEY}`);
  log(`  analysis:  ${s.analysis || '(none)'}`);
  log(`  execution: ${s.execution || '(none for this analysis)'}`);
  for (const [name, p] of Object.entries(PHASES)) {
    const text = s.files[name];
    log(`  ${p.n} ${name.padEnd(12)} ${text ? statusOf(text) || '(no Status line)' : '-'}`);
  }
  if (s.result) log(`  last result: ${s.result.passed} passed, ${s.result.failed} failed`);
  const n = nextStep(s);
  log(`  next: ${n.phase ? `run phase ${PHASES[n.phase].n} (${n.phase})` : n.wait ? `review ${PHASES[n.wait].file} and set Status: APPROVED` : 'nothing, all phases done'}`);
}

/** Test cases that 03 says are covered by an existing test of another story (no duplicates), as { caseId: coveringId }.
 *  03 lists them as table rows "| <TC-ID> ... | <covering TC-ID> ... |"; only counted if the covering test really exists. */
function coveredElsewhere(md, inv) {
  const allIds = new Set(inv.map((t) => t.id).filter(Boolean));
  const out = {};
  for (const line of (md || '').split('\n')) {
    const cells = line.split('|').slice(1, -1);
    const id = cells.length > 1 && (cells[0].match(TC_ID) || [])[0];
    if (!id || out[id]) continue;
    const cover = cells.slice(1).map((c) => (c.match(TC_ID) || [])[0]).find((x) => x && x !== id && allIds.has(x));
    if (cover) out[id] = cover;
  }
  return out;
}

// ---------- the story's automated tests (for the duplicate checks) ----------
/** Every test( line in tests/ui|api|db: { id, file, title (without TC-ID and tags), story (has @KEY) }. */
async function testInventory() {
  const tag = new RegExp(`@${KEY.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  const out = [];
  for (const dir of ['tests/ui', 'tests/api', 'tests/db']) {
    for (const f of (await readdir(dir).catch(() => [])).filter((x) => x.endsWith('.spec.ts'))) {
      const file = `${dir}/${f}`;
      for (const line of (await readText(file)).split('\n')) {
        const m = line.match(/\btest\(\s*(['"`])(.*?)\1/);
        if (!m) continue;
        const id = (m[2].match(TC_ID) || [])[0] || '';
        const title = norm(m[2].replace(TC_ID, '').replace(/@[\w-]+/g, '').replace(/^[\s:\-–|]+/, '')).toLowerCase();
        out.push({ id, file, title, story: IS_JIRA ? tag.test(line) : true });
      }
    }
  }
  return out;
}

function duplicateProblems(inv) {
  const problems = [];
  const mine = inv.filter((t) => t.story && t.id);
  const count = new Map();
  for (const t of mine) count.set(t.id, (count.get(t.id) || 0) + 1);
  for (const [id, n] of count) if (n > 1) problems.push(`${id} has ${n} tests for ${KEY} (duplicate)`);
  for (const t of mine) {
    const same = inv.filter((o) => o !== t && o.file === t.file && o.title && o.title === t.title);
    if (same.length) problems.push(`${t.id} in ${t.file} has the same title as ${same.map((o) => o.id || '(no TC-ID)').join(', ')} (duplicate)`);
  }
  return [...new Set(problems)];
}

// ---------- running Claude ----------
const short = (text, n = 110) => { const t = String(text ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const rel = (f) => (f ? path.relative(process.cwd(), String(f)) || String(f) : '');

/** One readable line for a tool call from the stream. */
function describeTool(name, input = {}) {
  if (name === 'Bash') return `Bash: ${short(input.description || input.command, 100)}`;
  if (['Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(name)) return `${name} ${rel(input.file_path || input.notebook_path)}`;
  if (name === 'Glob' || name === 'Grep') return `${name} ${short(input.pattern, 80)}${input.path ? ` in ${rel(input.path)}` : ''}`;
  if (name === 'Agent' || name === 'Task') return `Agent ${input.subagent_type || ''}: ${short(input.description, 80)}`;
  if (name === 'Skill') return `Skill /${input.skill || input.name || ''}`;
  if (name === 'TodoWrite') return 'Updating its task list';
  const mcp = name.match(/^mcp__([^_]+(?:-[^_]+)*)__(.+)$/);
  if (mcp) {
    const what = input.issueIdOrKey || input.jql || input.url || input.intent || input.element || input.locations?.join?.(', ') || '';
    const app = { 'playwright-test': 'Playwright', atlassian: 'Jira' }[mcp[1]] || mcp[1];
    return `${app} ${mcp[2]}${what ? `: ${short(what, 80)}` : ''}`;
  }
  return name;
}

/** Runs one headless Claude call and prints its progress live: every tool call (agents' calls indented), short notes,
 *  and a heartbeat when nothing has happened for a minute (e.g. a long Playwright run). */
function claude(prompt, tools, label = 'Claude') {
  const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--allowedTools', ...tools,
    '--strict-mcp-config', '--mcp-config', '.mcp.json'];
  return new Promise((resolve) => {
    const child = spawn('claude', args, { stdio: ['ignore', 'pipe', 'inherit'] });
    let result = null;
    let calls = 0;
    let last = { at: Date.now(), what: 'starting' };
    const agents = new Map(); // tool_use id of an Agent call -> agent name, to label its own tool calls
    const beat = setInterval(() => {
      const idle = Date.now() - last.at;
      if (idle >= 60000) step(`${label} │ … still working (${dur(idle)} since: ${last.what})`);
    }, 60000);
    child.on('error', (e) => { clearInterval(beat); fail(`could not start claude: ${e.message}`); });
    createInterface({ input: child.stdout }).on('line', (line) => {
      let e;
      try { e = JSON.parse(line); } catch { return; }
      if (e.type === 'result') { result = e; return; }
      if (e.type !== 'assistant') return;
      const who = e.parent_tool_use_id ? `  ↳ ${agents.get(e.parent_tool_use_id) || 'agent'}: ` : '';
      for (const c of e.message?.content || []) {
        if (c.type === 'tool_use') {
          calls++;
          if (c.name === 'Agent' || c.name === 'Task') agents.set(c.id, c.input?.subagent_type || 'agent');
          last = { at: Date.now(), what: describeTool(c.name, c.input) };
          if (!QUIET) step(`${label} │ ${who}${last.what}`);
        } else if (c.type === 'text' && !who && !QUIET) {
          const first = c.text.split('\n').find((l) => l.trim());
          if (first) step(`${label} │ 💬 ${short(first, 120)}`);
          last = { at: Date.now(), what: 'writing' };
        }
      }
    });
    child.on('close', (code) => {
      clearInterval(beat);
      const out = result || { is_error: true, result: '' };
      resolve({ ok: code === 0 && !out.is_error, text: out.result || '', cost: out.total_cost_usd, calls });
    });
  });
}

async function featureName(s) {
  const given = option('--feature');
  if (given) return given;
  const fromReq = (s.files.requirements || '').match(/^Inputs:\s*`?inputs\/([^/`]+)\//m)?.[1];
  if (fromReq) return fromReq;
  const old = await readJson(fingerprintFile, null);
  if (old?.feature) return old.feature;
  const dirs = (await readdir('inputs', { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);
  if (dirs.length === 1) return dirs[0];
  if (!IS_JIRA) return KEY;
  fail(`can't tell which inputs/ folder to use; pass --feature <name> (found: ${dirs.join(', ') || 'none'})`);
}

async function runPhase(name, s, extra = '') {
  const p = PHASES[name];
  const target = IS_URL ? TARGET : KEY;
  const prompt = (name === 'requirements' ? `/${p.skill} ${await featureName(s)} ${IS_JIRA ? target : ''} ${extra}` : `/${p.skill} ${KEY} ${extra}`)
    .replace(/\s+/g, ' ').trim();
  log(`\n${'━'.repeat(78)}`);
  step(`▶ Phase ${p.n}/4 ${name}: ${prompt}`);
  if (DRY) { log('(dry run: not started)'); return; }
  const started = new Date().toISOString();
  const t0 = Date.now();
  const r = await claude(prompt, PHASE_TOOLS, `Phase ${p.n}`);
  log(`\n${r.text}\n`);
  step(`${r.ok ? '✔' : '✖'} Phase ${p.n} ${r.ok ? 'finished' : 'ended with an error'} in ${dur(Date.now() - t0)}`
    + ` · ${r.calls} tool calls${r.cost !== undefined ? ` · $${r.cost.toFixed(2)}` : ''}`);
  // Guardrail blocks during this phase: budget stops end the run, other blocks are only reported.
  const after = await readState();
  const dir = p.kind === 'analysis' ? after.analysis : (after.execution || latestDir('execution'));
  const blocks = (await readText(path.join(dir, 'guardrails.jsonl'))).split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return {}; } }).filter((b) => b.time >= started);
  if (blocks.length) log(`Guardrail blocks in this phase: ${blocks.length} (${[...new Set(blocks.map((b) => b.rule))].join(', ')})`);
  if (blocks.some((b) => String(b.rule).startsWith('budget'))) stopForHuman(`budget stop in phase ${p.n}; see ${dir}/guardrails.jsonl`);
  if (!r.ok) fail(`phase ${p.n} did not finish; see the output above`);
}

// ---------- checks after each phase ----------
function tableRows(md, heading) {
  const part = md.split(/^## /m).find((sec) => sec.startsWith(heading)) || '';
  return part.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1)
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
}
const caseKey = (c) => norm([c.title, ...c.steps, '|', ...c.expected].join(' '));
const coversOf = (c) => c.covers.split(/[,\s]+/).filter(Boolean);

async function checkPhase(name, s, ctx) {
  const f = s.files;
  const problems = [];
  if (name === 'requirements') {
    const { reqs } = parseRequirements(f.requirements);
    if (!reqs.length) problems.push('no requirements found in 01-requirements.md');
    const open = tableRows(f.requirements, 'Conflicts').filter((c) => c[1] && !/^none\b/i.test(c[1]) && !c.at(-1));
    if (open.length) problems.push(`${open.length} conflict(s) need a human to pick the correct source: ${open.map((c) => c[1]).join('; ')}`);
    if (ctx.prevReqs) {
      // Re-run after a source change: new requirements are fine, changed or removed ones need a human.
      const now = new Map(reqs.map((r) => [r.id, r]));
      const changed = ctx.prevReqs.filter((r) => now.has(r.id) && norm(now.get(r.id).text) !== norm(r.text));
      const removed = ctx.prevReqs.filter((r) => !now.has(r.id));
      ctx.added = reqs.filter((r) => !ctx.prevReqs.some((o) => o.id === r.id));
      log(`\nRequirements compared with analysis ${ctx.previous}: ${ctx.added.length} new, ${changed.length} changed, ${removed.length} removed`);
      for (const r of ctx.added) log(`  new:     ${r.id} ${r.text}`);
      for (const r of changed) problems.push(`${r.id} changed ("${r.text}" -> "${now.get(r.id).text}"); updating its test would change an expect()`);
      for (const r of removed) problems.push(`${r.id} was removed ("${r.text}"); its test cases and tests are kept until a human removes them`);
    }
  }
  if (name === 'testcases') {
    const cases = parseTestCases(f.testcases);
    const { reqs } = parseRequirements(f.requirements);
    if (!cases.length) problems.push('no test cases found in 02-test-cases.md');
    for (const c of cases) {
      if (!c.covers) problems.push(`${c.id} has no Covers: REQ-ID`);
      const kept = ctx.prevCases?.some((o) => o.id === c.id); // older kept test cases may predate the Preconditions rule
      if (!c.preconditions && !kept) problems.push(`${c.id} has no Preconditions line`);
      if (!c.expected.length) problems.push(`${c.id} has no Expected Results`);
    }
    const covered = new Set(cases.flatMap(coversOf));
    for (const r of reqs) if (!covered.has(r.id)) problems.push(`${r.id} has no test case`);
    const ids = new Map();
    for (const c of cases) ids.set(c.id, (ids.get(c.id) || 0) + 1);
    for (const [id, n] of ids) if (n > 1) problems.push(`${id} appears ${n} times (duplicate)`);
    const byText = new Map();
    for (const c of cases) { const k = caseKey(c); if (byText.has(k)) problems.push(`${c.id} repeats ${byText.get(k)} (duplicate)`); else byText.set(k, c.id); }
    if (ctx.prevCases) {
      // Kept test cases must be unchanged; new ones only for requirements that had none.
      const reqIds = new Set(reqs.map((r) => r.id));
      const now = new Map(cases.map((c) => [c.id, c]));
      const oldCovered = new Set();
      for (const old of ctx.prevCases.filter((c) => coversOf(c).every((r) => reqIds.has(r)))) {
        coversOf(old).forEach((r) => oldCovered.add(r));
        if (!now.has(old.id)) problems.push(`${old.id} from the previous run is missing (it must be kept)`);
        else if (caseKey(now.get(old.id)) !== caseKey(old)) problems.push(`${old.id} was changed (kept test cases stay as they were)`);
      }
      for (const c of cases.filter((x) => !ctx.prevCases.some((o) => o.id === x.id))) {
        const already = coversOf(c).filter((r) => oldCovered.has(r));
        if (already.length) problems.push(`${c.id} is new but covers ${already.join(', ')}, which already has a test case (duplicate)`);
      }
    }
  }
  if (name === 'automation') {
    if (!f.automation) problems.push('03-run-results.md was not written');
    if (s.execution && !(await readText(path.join(s.execution, 'results.json')))) {
      // Seen on SCRUM-12: the phase ran the tests with a reporter override, so no results.json was recorded and the
      // reports showed 0 passed. Re-run the story's tests once (no Claude) and record them in the same run folder.
      step('results.json is missing from the run folder: re-running this story\'s tests once to record the results (no Claude)…');
      spawnSync('npx', ['playwright', 'test', '--grep', `@${KEY}\\b`, '--retries=0'], { stdio: ['ignore', 'ignore', 'inherit'] });
      node(['tools/qa-run.mjs', 'finish', 'execution', KEY, path.basename(s.execution)]);
      if (!(await readText(path.join(s.execution, 'results.json')))) problems.push('results.json is still missing after re-running the tests');
    }
    const inv = await testInventory();
    const mine = new Set(inv.filter((t) => t.story && t.id).map((t) => t.id));
    const covered = { ...(ctx.covered || {}), ...coveredElsewhere(f.automation, inv) };
    for (const c of parseTestCases(f.testcases)) {
      if (mine.has(c.id)) continue;
      if (covered[c.id]) step(`  ${c.id}: no new test, already covered by existing test ${covered[c.id]} (listed in 03)`);
      else problems.push(`${c.id} has no automated test`);
    }
    for (const id of ctx.testsBefore || []) if (!mine.has(id)) problems.push(`${id} had a test before this run and it is gone`);
    problems.push(...duplicateProblems(inv));
  }
  if (name === 'healing') {
    if (!f.healing) problems.push('04-heal-report.md was not written');
    try { node(['tools/check-heal-diff.mjs', KEY]); } catch { problems.push('tools/check-heal-diff.mjs FAILED (an assertion, messages.config.ts or skip/fixme changed, or too many attempts)'); }
  }
  return problems;
}

/** Marks a phase file as checked by the script (not by a person), visibly. */
async function autoApprove(name, s) {
  const p = PHASES[name];
  const dir = p.kind === 'analysis' ? s.analysis : s.execution;
  const file = path.join(dir, p.file);
  let text = (await readFile(file, 'utf8')).replace(/^Status:.*$/m, `Status: ${AUTO_STATUS}`);
  if (!text.includes(AUTO_BANNER)) text = text.replace(/^Status:.*$/m, `$&\n${AUTO_BANNER}`);
  await writeFile(file, text);
  const runFile = path.join(dir, 'run.json');
  const run = await readJson(runFile, {});
  const orch = run.orchestrator || { mode: 'auto', note: 'End-to-end run without human approval. Please check the outputs.', autoApproved: [] };
  if (!orch.autoApproved.includes(p.file)) orch.autoApproved.push(p.file);
  await writeFile(runFile, JSON.stringify({ ...run, orchestrator: orch }, null, 2) + '\n');
  step(`✔ Checks passed: ${file} -> Status: ${AUTO_STATUS}`);
}

// ---------- change detection ----------
async function docsFingerprint(feature) {
  const out = {};
  for (const name of (await readdir(path.join('inputs', feature)).catch(() => [])).sort()) {
    const buf = await readFile(path.join('inputs', feature, name)).catch(() => null);
    if (buf) out[name] = hash(buf);
  }
  return out;
}

/** Summary + description of the Jira issue, fetched read-only in a short Claude call. */
async function jiraFingerprint() {
  if (!IS_JIRA) return '';
  step(`Checking Jira ${KEY} for changes (read only)…`);
  const r = await claude(`Use the atlassian MCP (read only) to fetch Jira issue ${IS_URL ? TARGET : KEY} with getJiraIssue `
    + '(call getAccessibleAtlassianResources first if you need the cloudId). Do not change anything. '
    + 'Reply with ONLY a JSON object {"summary": "...", "description": "..."} with both fields copied verbatim, nothing else.', JIRA_READ, 'Jira check');
  let issue;
  try { issue = JSON.parse(r.text.match(/\{[\s\S]*\}/)?.[0]); } catch { fail(`could not read Jira issue ${KEY} (run /mcp and log in to atlassian). Reply: ${r.text.slice(0, 300)}`); }
  return hash(norm(`${issue.summary}\n${issue.description}`));
}

async function currentFingerprint(s) {
  const feature = await featureName(s);
  return { feature, docs: await docsFingerprint(feature), jira: await jiraFingerprint() };
}

async function saveFingerprint(s, fp) {
  await writeFile(fingerprintFile, JSON.stringify({ ...fp, analysis: path.basename(s.analysis), saved: new Date().toISOString() }, null, 2) + '\n');
}

function whatChanged(old, now) {
  const changes = [];
  if (old.jira && now.jira && old.jira !== now.jira) changes.push(`Jira ${KEY} summary/description`);
  for (const name of new Set([...Object.keys(old.docs || {}), ...Object.keys(now.docs)])) {
    if (!old.docs?.[name]) changes.push(`new file inputs/${now.feature}/${name}`);
    else if (!now.docs[name]) changes.push(`removed file inputs/${now.feature}/${name}`);
    else if (old.docs[name] !== now.docs[name]) changes.push(`changed file inputs/${now.feature}/${name}`);
  }
  return changes;
}

// ---------- end-to-end loop ----------
async function pipeline(s, ctx = {}) {
  let fp = ctx.fingerprint;
  for (let guard = 0; guard < 8; guard++) {
    const n = nextStep(s);
    if (n.done) break;
    const name = n.phase || n.wait;
    if (n.phase) {
      let extra = '';
      if (ctx.previous && (name === 'requirements' || name === 'testcases')) extra = `previous:${ctx.previous}`;
      if (name === 'automation') {
        // Never generate a test twice: if the story already has tests, only the missing test cases are automated.
        const inv = await testInventory();
        ctx.testsBefore = [...new Set(inv.filter((t) => t.story && t.id).map((t) => t.id))];
        const cases = DRY && !s.files.testcases ? [] : parseTestCases(s.files.testcases || '');
        const missing = cases.map((c) => c.id).filter((id) => !ctx.testsBefore.includes(id) && !ctx.covered?.[id]);
        if (ctx.testsBefore.length) {
          extra = `only:${missing.join(',') || '-'}`;
          step(`${KEY} already has ${ctx.testsBefore.length} test(s); automating only the missing ones: ${missing.join(', ') || 'none'}`);
        }
      }
      await runPhase(name, s, extra);
    }
    if (DRY) {
      log(`(dry run: would check ${PHASES[name].file} and set Status: ${AUTO_STATUS})`);
      s = { ...s, analysis: s.analysis || '(dry run)', execution: PHASES[name].kind === 'execution' ? s.execution || '(dry run)' : s.execution,
        files: { ...s.files, [name]: `Status: ${AUTO_STATUS}` } };
      continue;
    }
    s = await readState();
    step(`Checking ${PHASES[name].file} (phase ${PHASES[name].n})…`);
    const problems = await checkPhase(name, s, ctx);
    if (problems.length) stopForHuman(`phase ${PHASES[name].n} checks failed:\n  - ${problems.join('\n  - ')}\nReview ${PHASES[name].file} (left as ${statusOf(s.files[name]) || 'DRAFT'}), then run again.`);
    await autoApprove(name, s);
    s = await readState();
  }
  if (DRY) return;
  await saveFingerprint(s, fp || await currentFingerprint(s));
  const other = failureRows(s.files.automation, NOT_HEALABLE, 'own');
  const regression = failureRows(s.files.automation, /./, 'regression');
  const regressionHealable = failureRows(s.files.automation, HEALABLE, 'regression');
  log('');
  step(`■ ${KEY}: end-to-end run finished (total ${dur(Date.now() - runStart)}).`);
  printStatus(s);
  if (other.length) log(`\nThis story's failures that are not healed (APP_BUG / ENVIRONMENT / UNKNOWN): ${other.length}. See ${s.execution}/03-run-results.md`);
  if (regression.length) log(`Regression failures in other stories' tests: ${regression.length}`
    + `${regressionHealable.length ? ` (${regressionHealable.length} healable; not healed automatically because those tests were reviewed by a person: run /heal-tests ${KEY} after checking 03)` : ''}.`);
  log(`\n${'='.repeat(78)}\n⚠ AUTO RUN: produced end to end without human approval. Please check the outputs:`
    + `\n   ${s.analysis}/01-requirements.md\n   ${s.analysis}/02-test-cases.md\n   ${s.execution}/03-run-results.md`
    + `${s.files.healing ? `\n   ${s.execution}/04-heal-report.md` : ''}\n   ${s.execution}/summary.html\n${'='.repeat(78)}`);
  await offerPublish(s);
}

/** Asks a yes/no question in the terminal (default no). */
function askYesNo(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (a) => { rl.close(); log(`${question}${a}`); resolve(/^y(es)?$/i.test(a.trim())); });
  });
}

/** After a finished run: show what would go to Jira and ask before anything is written (CLAUDE.md rule 11). */
async function offerPublish(s) {
  const later = `To publish later: /publish-results ${KEY} (in Claude Code)`;
  if (!process.stdin.isTTY || flag('--no-publish')) { log(`\n${later}`); return; }
  const r = spawnSync('node', ['tools/publish-results.mjs', KEY, path.basename(s.execution)], { encoding: 'utf8' });
  if (r.status !== 0) { log(`\nJira publish not offered: ${(r.stdout || r.stderr).trim().split('\n')[0].replace(/^STOP:\s*/, '')}`); return; }
  const bugs = Number((r.stdout.match(/^Bugs to raise: (\d+)/m) || [])[1] || 0);
  log(`\n${'━'.repeat(78)}\nPublish to Jira? Nothing is written unless you answer y. What would be posted:\n\n${r.stdout.trim()}\n${'━'.repeat(78)}`);
  const comment = await askYesNo(`Post the summary comment and attach ${KEY}.xlsx + summary.html to ${KEY}? [y/N] `);
  const bug = bugs ? await askYesNo(`Create ${bugs} bug(s) in Jira, linked to ${KEY}? [y/N] `) : false;
  if (!comment && !bug) { log(`Nothing was written to Jira. ${later}`); return; }
  const parts = [comment && 'comment', bug && 'bugs'].filter(Boolean).join(',');
  const prompt = `/publish-results ${KEY} ${path.basename(s.execution)} confirmed:${parts}`;
  step(`▶ Publishing to Jira: ${prompt}`);
  const t0 = Date.now();
  const res = await claude(prompt, PUBLISH_TOOLS, 'Publish');
  log(`\n${res.text}\n`);
  step(`${res.ok ? '✔' : '✖'} Publish ${res.ok ? 'finished' : 'ended with an error'} in ${dur(Date.now() - t0)}${res.cost !== undefined ? ` · $${res.cost.toFixed(2)}` : ''}`);
}

async function rerunFinishedStory(s) {
  step(`${KEY}: all phases are done. Checking the sources for changes…`);
  if (DRY) { log('(dry run: would fetch the Jira issue and compare it and the input files with the saved fingerprint)'); return; }
  const now = await currentFingerprint(s);
  const old = await readJson(fingerprintFile, null);
  if (!old) {
    await saveFingerprint(s, now);
    log(`No fingerprint yet: saved one in ${fingerprintFile}. From the next run, changes in Jira or inputs/ are detected.`);
  }
  const changes = old ? whatChanged(old, now) : [];
  if (!changes.length) {
    const cases = parseTestCases(s.files.testcases);
    const inv = await testInventory();
    const have = new Set(inv.filter((t) => t.story && t.id).map((t) => t.id));
    const covered = coveredElsewhere(s.files.automation, inv);
    const missing = cases.map((c) => c.id).filter((id) => !have.has(id) && !covered[id]);
    if (Object.keys(covered).length) log(`${Object.keys(covered).length} test case(s) are covered by existing tests of other stories (see 03), not missing.`);
    if (!missing.length) {
      step('No change in the sources and every test case has a test. Re-running the existing tests; failures are classified and healed.');
      process.exit(await healFailed());
    }
    log(`No change in the sources, but ${missing.length} test case(s) have no test yet: ${missing.join(', ')}`);
    return pipeline({ ...s, execution: '', files: { requirements: s.files.requirements, testcases: s.files.testcases } }, { fingerprint: now, covered });
  }
  log(`Changed: ${changes.join('; ')}`);
  log('Running phase 1 again (existing REQ-IDs kept); only new requirements get test cases and tests.');
  const ctx = { fingerprint: now, previous: path.basename(s.analysis),
    prevReqs: parseRequirements(s.files.requirements).reqs, prevCases: parseTestCases(s.files.testcases) };
  return pipeline({ analysis: '', execution: '', files: {} }, ctx);
}

// ---------- heal failed tests of existing scripts ----------
// Runs the story's existing tests (tests-only run, no Claude). If any fail: /classify-failures -> checks -> APPROVED-AUTO ->
// /heal-tests (LOCATOR / TIMING / TEST_DATA only) -> heal check -> APPROVED-AUTO. APP_BUG / ENVIRONMENT / UNKNOWN are reported, not healed.
// The skills and qa-run.mjs work on the run in LATEST.json, so it points to this run while they work and is restored afterwards
// (same as tools/run-fault.mjs): the reviewed phase 3/4 run stays the story's current one.
async function healFailed() {
  const latestFile = path.join(storyDir, 'LATEST.json');
  const latestBefore = await readText(latestFile);
  step(`Running ${KEY}'s existing tests (no Claude)…`);
  const env = { ...process.env, QA_TESTS_ONLY: '1' };
  const dir = execFileSync('node', ['tools/qa-run.mjs', 'start', 'execution', KEY], { env, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
  const ts = path.basename(dir);
  spawnSync('npx', ['playwright', 'test', '--grep', `@${KEY}\\b`, '--retries=0'], { stdio: ['ignore', QUIET ? 'ignore' : 'inherit', 'inherit'] });
  node(['tools/qa-run.mjs', 'finish', 'execution', KEY, ts]);
  const result = (await readJson(path.join(dir, 'run.json'), {})).result || {};
  step(`Tests: ${result.passed ?? 0} passed, ${result.failed ?? 0} failed (run ${dir})`);
  if (!result.failed) { step('Nothing failed, nothing to heal.'); return 0; }

  const restore = async () => { if (latestBefore) await writeFile(latestFile, latestBefore); node(['tools/dashboard.mjs']); };
  const stop = async (msg) => { await restore(); stopForHuman(msg); };
  await writeFile(latestFile, JSON.stringify({ ...(latestBefore ? JSON.parse(latestBefore) : {}), execution: ts }, null, 2) + '\n');
  const run = async (label, prompt) => {
    step(`▶ ${label}: claude -p "${prompt}"`);
    const t0 = Date.now();
    const r = await claude(prompt, PHASE_TOOLS, label);
    step(`${r.ok ? '✔' : '✖'} ${label} finished in ${dur(Date.now() - t0)} · ${r.calls} tool calls${r.cost !== undefined ? ` · $${r.cost.toFixed(2)}` : ''}`);
    if (!r.ok) await stop(`${label} ended with an error. ${short(r.text, 300)}`);
  };

  await run('Classify', `/classify-failures ${KEY} ${ts}`);
  const s03 = { execution: dir, files: { automation: await readText(path.join(dir, PHASES.automation.file)) } };
  if (!s03.files.automation) await stop(`03-run-results.md was not written in ${dir}`);
  await autoApprove('automation', s03);
  const healable = failureRows(s03.files.automation, HEALABLE, 'all');
  const notHealable = failureRows(s03.files.automation, NOT_HEALABLE, 'all');
  if (notHealable.length) step(`Not healed (APP_BUG / ENVIRONMENT / UNKNOWN): ${notHealable.length}. See ${dir}/03-run-results.md`);
  if (!healable.length) { await restore(); step('No LOCATOR / TIMING / TEST_DATA failure: nothing to heal.'); return 1; }

  step(`Healing ${healable.length} failure(s) marked LOCATOR / TIMING / TEST_DATA…`);
  await run('Heal', `/heal-tests ${KEY} ${ts}`);
  const s04 = { execution: dir, files: { healing: await readText(path.join(dir, PHASES.healing.file)) } };
  const problems = await checkPhase('healing', s04, {});
  if (problems.length) await stop(`heal checks failed:\n  - ${problems.join('\n  - ')}\nReview ${dir}/04-heal-report.md (left as DRAFT).`);
  await autoApprove('healing', s04);
  await restore();
  const rerun = (s04.files.healing.match(/Rerun after heal:\s*(\d+) passed,\s*(\d+) failed/) || []);
  step(`■ ${KEY}: heal finished.${rerun.length ? ` Rerun after heal: ${rerun[1]} passed, ${rerun[2]} failed.` : ''}`);
  log(`\n⚠ AUTO HEAL: please check ${dir}/03-run-results.md, ${dir}/04-heal-report.md and the page object changes (git diff).`);
  return rerun.length && rerun[2] === '0' && !notHealable.length ? 0 : 1;
}

// ---------- main ----------
const s = await readState();
if (flag('--status')) { printStatus(s); process.exit(0); }
if (flag('--heal-failed')) {
  log(`${'='.repeat(78)}\nHEAL FAILED TESTS for ${KEY}: classify + heal without human approval. Outputs are marked ${AUTO_STATUS}.`
    + `\nStarted ${new Date().toLocaleString()}${DRY ? ' (dry run)' : ` · log: ${LOG_FILE}`}\n${'='.repeat(78)}`);
  if (DRY) { log('(dry run: would run the tests, then /classify-failures and /heal-tests if anything fails)'); process.exit(0); }
  process.exit(await healFailed());
}

if (!AUTO) {
  const n = nextStep(s);
  if (n.wait) { log(`Waiting for review: ${PHASES[n.wait].file} is "${statusOf(s.files[n.wait])}". Set Status: APPROVED, then run this again.`); process.exit(0); }
  if (n.done) { log(`${KEY}: all phases are done.`); printStatus(s); process.exit(0); }
  await runPhase(n.phase, s);
  if (!DRY) log(`\nPhase ${PHASES[n.phase].n} done. Review ${PHASES[n.phase].file}, set Status: APPROVED, then run: node tools/orchestrate.mjs ${KEY}`);
  process.exit(0);
}

log(`${'='.repeat(78)}\nEND-TO-END RUN for ${KEY}: no human approval between phases. Outputs are marked ${AUTO_STATUS}.`
  + `\nStarted ${new Date().toLocaleString()}${DRY ? ' (dry run)' : ` · log: ${LOG_FILE}`}${QUIET ? ' · quiet' : ''}\n${'='.repeat(78)}`);
if (nextStep(s).done) await rerunFinishedStory(s);
else await pipeline(s);
