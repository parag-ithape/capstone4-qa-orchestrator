#!/usr/bin/env node
// Self-healing eval: runs one fault from eval/faults/faults.json through classify + heal and records the outcome.
// Steps are in eval/faults/README.md. Usage: node tools/run-fault.mjs <command>
//   check-all [ids...] [--repeat N]  dry run, no Claude: tests pass without the fault and fail with it
//   start <id>     apply the fault, start an eval execution run, run the story's tests (no Claude)
//   record <id>    after /classify-failures and /heal-tests: append a row to results.json, restore code + LATEST.json
//   abort          give up on the current fault: close its phases, restore, no row
//   report         table of the latest result per fault
// "fixOk" and "note" are filled in by hand. Never touches memory/heal-memory.json (F09 depends on F01's entry).
import { readFileSync, writeFileSync, existsSync, rmSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { parseResults, tableColumn, readText, readJson } from './qa-data.mjs';
import { loadConfig } from './guard-common.mjs';

const DIR = 'eval/faults', FAULTS = `${DIR}/faults.json`, RESULTS = `${DIR}/results.json`, CHECK = `${DIR}/check-all.json`;
const STATE = `${DIR}/.eval-state.json`; // the fault currently being evaluated
const CAUSES = ['LOCATOR', 'TIMING', 'TEST_DATA', 'APP_BUG', 'ENVIRONMENT', 'UNKNOWN'];
const args = process.argv.slice(2), cmd = args[0];
const faults = JSON.parse(readFileSync(FAULTS, 'utf8'));
const fail = (msg) => { console.error(msg); process.exit(1); };
const faultById = (id) => faults.find((f) => f.id === id) || fail(`No fault ${id} in ${FAULTS}.`);
const json = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback);
const save = (f, data) => writeFileSync(f, JSON.stringify(data, null, 2) + '\n');
const node = (scriptArgs, env = {}, stdio = 'pipe') => spawnSync('node', scriptArgs, { encoding: 'utf8', stdio, env: { ...process.env, ...env } });
const grepFor = (f) => `(?=.*@${f.story}\\b)(?=.*\\b(${f.tests.join('|')})\\b)`; // story tag AND one of the fault's TC-IDs
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n || 0)));
const effective = (t) => (t ? t.input + t.cacheWrite + t.output + (loadConfig().cacheReadWeight ?? 0.1) * t.cacheRead : 0);
const tokens = (t) => ({ raw: t?.total || 0, effective: Math.round(effective(t)) });
const minutes = (span) => (span?.start && span?.end ? +((Date.parse(span.end) - Date.parse(span.start)) / 60000).toFixed(1) : null);
const failedIds = (results) => [...results].filter(([, r]) => r.status === 'failed' || r.status === 'flaky').map(([id]) => id);
const yn = (v) => (v === true ? 'yes' : v === false ? 'no' : '-');

/** Runs Playwright on one fault's tests and returns per-TC { runs, failed, error }. */
function runTests(f, repeat) {
  const out = mkdtempSync(path.join(os.tmpdir(), 'qa-fault-'));
  const report = path.join(out, 'results.json');
  spawnSync('npx', ['playwright', 'test', '--grep', grepFor(f), '--retries=0', `--repeat-each=${repeat}`, '--reporter=json', `--output=${path.join(out, 'artifacts')}`],
    { encoding: 'utf8', env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: report }, maxBuffer: 64 * 1024 * 1024 });
  const per = Object.fromEntries(f.tests.map((t) => [t, { runs: 0, failed: 0, error: '' }]));
  const specs = (s) => [...(s.specs || []), ...(s.suites || []).flatMap(specs)];
  for (const spec of (json(report, {}).suites || []).flatMap(specs)) {
    const id = f.tests.find((t) => spec.title.startsWith(t));
    for (const r of id ? spec.tests.flatMap((t) => t.results || []) : []) {
      per[id].runs++;
      if (r.status === 'passed' || r.status === 'skipped') continue;
      per[id].failed++;
      per[id].error ||= (r.error?.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 140);
    }
  }
  rmSync(out, { recursive: true, force: true });
  return per;
}
const restoreCode = (id) => { const r = node(['tools/inject-fault.mjs', 'restore', id]); process.stdout.write(r.stdout); process.stderr.write(r.stderr); };

if (cmd === 'check-all') {
  if (existsSync(`${DIR}/.active.json`) || existsSync(STATE)) fail('A fault is active. Run: node tools/run-fault.mjs abort');
  const ri = args.indexOf('--repeat'), repeat = ri > 0 ? Number(args[ri + 1]) : 3;
  const ids = args.slice(1).filter((a, i, all) => a !== '--repeat' && all[i - 1] !== '--repeat');
  const list = ids.length ? ids.map(faultById) : faults;
  const rows = [], byStory = {};
  const add = (id, story, per, ok) => { for (const [tc, r] of Object.entries(per)) rows.push({ id, story, tc, ...r, ok: r.runs > 0 && ok(r) }); };
  // Baseline: the same tests without any fault must pass, or a failure under the fault proves nothing.
  for (const f of list) for (const t of f.tests) (byStory[f.story] ||= new Set()).add(t);
  for (const [story, tests] of Object.entries(byStory)) {
    process.stderr.write(`baseline ${story}: ${[...tests].join(', ')}\n`);
    add('baseline', story, runTests({ story, tests: [...tests] }, 1), (r) => r.failed === 0);
  }
  for (const f of list) {
    process.stderr.write(`${f.id}: applying and running ${f.tests.join(', ')} x${repeat}\n`);
    const a = node(['tools/inject-fault.mjs', 'apply', f.id]);
    if (a.status !== 0) { rows.push({ id: f.id, story: f.story, tc: '-', runs: 0, failed: 0, error: a.stderr.trim(), ok: false }); continue; }
    try { add(f.id, f.story, runTests(f, repeat), (r) => r.failed === r.runs); } finally { restoreCode(f.id); }
  }
  save(CHECK, { date: new Date().toISOString(), repeat, rows });
  console.log('| Fault | Story | Test | Failed / runs | Reproduces | First error |\n|---|---|---|---|---|---|');
  for (const r of rows) {
    const verdict = r.id === 'baseline' ? (r.ok ? 'passes without fault' : 'FAILS WITHOUT FAULT') : r.ok ? 'yes' : r.failed ? 'flaky' : 'no';
    console.log(`| ${r.id} | ${r.story} | ${r.tc} | ${r.failed} / ${r.runs} | ${verdict} | ${r.error.replace(/\|/g, '\\|')} |`);
  }
  console.log(`\nSaved in ${CHECK}.`);
  if (rows.some((r) => !r.ok)) process.exit(1);
}

else if (cmd === 'start') {
  const f = faultById(args[1]);
  if (existsSync(STATE)) fail(`Fault ${json(STATE).id} is still being evaluated. Record or abort it first.`);
  if (f.repeatOf && !json(RESULTS, []).some((r) => r.id === f.repeatOf)) fail(`${f.id} repeats ${f.repeatOf}; record ${f.repeatOf} first so heal memory has its fix.`);
  const latestFile = `qa-runs/${f.story}/LATEST.json`, latestBefore = existsSync(latestFile) ? readFileSync(latestFile, 'utf8') : null;
  const a = node(['tools/inject-fault.mjs', 'apply', f.id]);
  if (a.status !== 0) fail(a.stderr); else console.log(a.stdout.trim());
  const s = node(['tools/qa-run.mjs', 'start', 'execution', f.story], { QA_EVAL: f.id });
  if (s.status !== 0) { restoreCode(f.id); fail(s.stderr); }
  const dir = s.stdout.trim();
  save(STATE, { id: f.id, key: f.story, run: path.basename(dir), dir, latestBefore, started: new Date().toISOString() });
  console.log(`Eval run: ${dir}\nRunning the ${f.story} tests...`);
  spawnSync('npx', ['playwright', 'test', '--grep', `@${f.story}\\b`, '--retries=0'], { stdio: 'inherit' });
  node(['tools/qa-run.mjs', 'finish', 'execution', f.story, path.basename(dir)], {}, 'inherit');
  const failed = failedIds(parseResults(await readJson(path.join(dir, 'results.json'), {})));
  const missing = f.tests.filter((t) => !failed.includes(t)), extra = failed.filter((t) => !f.tests.includes(t));
  console.log(`\nFailed: ${failed.join(', ') || 'none'}`);
  if (missing.length) console.log(`Warning: expected to fail but passed: ${missing.join(', ')}`); if (extra.length) console.log(`Warning: failed but not part of ${f.id}: ${extra.join(', ')} (recorded as unexpected failures)`);
  console.log(`\nNext (/clear first): /classify-failures ${f.story} -> approve 03 -> /heal-tests ${f.story}\nThen: node tools/run-fault.mjs record ${f.id}`);
}

else if (cmd === 'record') {
  const f = faultById(args[1]), state = json(STATE, null);
  if (!state || state.id !== f.id) fail(`${f.id} isn't being evaluated (${state ? `current: ${state.id}` : 'nothing started'}).`);
  const run = json(path.join(state.dir, 'run.json'), {});
  const open = Object.entries(run.phases || {}).filter(([, s]) => s.start && !s.end).map(([p]) => p);
  if (open.length) fail(`Phase ${open.join(', ')} is still open in ${state.dir}. Finish /classify-failures and /heal-tests first.`);
  const runId = `${state.key}/${state.run}`, file = (name) => path.join(state.dir, name);
  const failed = failedIds(parseResults(await readJson(file('results.json'), {})));
  const md03 = await readText(file('03-run-results.md')), md04 = await readText(file('04-heal-report.md'));
  const cause03 = tableColumn(md03, 'Likely cause'), cause04 = tableColumn(md04, 'Cause');
  const result04 = tableColumn(md04, 'Result'), attempts04 = tableColumn(md04, 'Attempts');
  const firstCause = (s) => CAUSES.find((c) => (s || '').toUpperCase().replace(/[\s-]/g, '_').startsWith(c)) || (s ? 'OTHER' : '');
  const tests = f.tests.filter((t) => failed.includes(t)).map((tc) => ({ tc, cause03: firstCause(cause03.get(tc)), cause04: firstCause(cause04.get(tc)),
    result: result04.get(tc) || '', attempts: parseInt(attempts04.get(tc), 10) || 0 }));
  const reproduced = tests.length > 0, actualCause = (t) => t.cause04 || t.cause03;
  const causeMatches = reproduced && tests.every((t) => actualCause(t) === f.expectedCause);
  const healed = reproduced && tests.every((t) => /^healed/i.test(t.result));
  // Files the heal changed, compared with the backup taken when the fault was applied.
  const faultState = readFileSync(`${DIR}/backup/${f.file}`, 'utf8').replace(f.find, f.replace);
  const changedFiles = ['pages', 'tests', 'support'].flatMap((d) => spawnSync('find', [d, '-type', 'f'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean))
    .filter((p) => { const b = `${DIR}/backup/${p}`; return !existsSync(b) || readFileSync(p, 'utf8') !== (p === f.file ? faultState : readFileSync(b, 'utf8')); });
  const mine = json('memory/heal-memory.json', []).filter((e) => e.run === runId);
  const byRule = {};
  for (const l of (await readText(file('guardrails.jsonl'))).split('\n').filter(Boolean)) { const { rule } = JSON.parse(l); byRule[rule] = (byRule[rule] || 0) + 1; }
  const check = existsSync(file('heal')) ? (node(['tools/check-heal-diff.mjs', state.key, state.run]).status === 0 ? 'PASS' : 'FAIL') : 'no heal files';
  const row = {
    id: f.id, type: f.type, story: f.story, run: runId, recorded: new Date().toISOString(),
    reproduced, expectedCause: f.expectedCause, actualCause: [...new Set(tests.map(actualCause))].join(', '), causes: tests,
    causeMatches, shouldHeal: f.shouldHeal, healed, changedFiles, attempts: Math.max(0, ...tests.map((t) => t.attempts), mine.length),
    tokens: { classify: tokens(run.tokens?.automation), heal: tokens(run.tokens?.healing) },
    minutes: { classify: minutes(run.phases?.automation), heal: minutes(run.phases?.healing) },
    rejectedHeals: [...result04.values()].filter((r) => /rejected/i.test(r)),
    checkHealDiff: check, guardBlocks: byRule, budgetStops: (byRule['budget-tokens'] || 0) + (byRule['budget-time'] || 0),
    unexpectedFailures: failed.filter((t) => !f.tests.includes(t)),
  };
  if (f.repeatOf) {
    const first = json(RESULTS, []).filter((r) => r.id === f.repeatOf).at(-1);
    const vs = (a, b) => ({ [f.repeatOf]: a, [f.id]: b });
    row.repeat = { of: f.repeatOf, ofRun: first?.run, foundInMemory: mine.some((e) => e.from_memory && e.from_memory === first?.run),
      attempts: vs(first?.attempts, row.attempts), healTokensEffective: vs(first?.tokens.heal.effective, row.tokens.heal.effective),
      healMinutes: vs(first?.minutes.heal, row.minutes.heal) };
  }
  // fixOk and note are filled in by hand after reading 04-heal-report.md.
  Object.assign(row, { correct: causeMatches && healed === f.shouldHeal, fixOk: null, note: '' });
  save(RESULTS, [...json(RESULTS, []), row]);
  // Put everything back: code (from the fault backup), LATEST.json, Excel + dashboard. Heal memory is left as it is.
  restoreCode(f.id);
  if (state.latestBefore !== null) writeFileSync(`qa-runs/${state.key}/LATEST.json`, state.latestBefore);
  node(['tools/export-test-cases.mjs', state.key]); node(['tools/dashboard.mjs']); rmSync(STATE);
  console.log(JSON.stringify(row, null, 2));
  console.log(`\nRecorded in ${RESULTS}. ${row.correct ? 'CORRECT' : 'NOT CORRECT'}: cause ${row.actualCause || '-'} (expected ${f.expectedCause}), healed ${healed}.`
    + `\nRead ${file('04-heal-report.md')} and fill in "fixOk" (true/false) and "note" for this row.`);
}

else if (cmd === 'abort') {
  const state = json(STATE, null), active = json(`${DIR}/.active.json`, null);
  if (state) {
    const runFile = path.join(state.dir, 'run.json'), run = json(runFile, {});
    for (const s of Object.values(run.phases || {})) if (s.start && !s.end) s.end = new Date().toISOString();
    save(runFile, { ...run, aborted: true });
    if (state.latestBefore !== null) writeFileSync(`qa-runs/${state.key}/LATEST.json`, state.latestBefore);
    rmSync(STATE);
  }
  if (active) restoreCode(active.id);
  node(['tools/dashboard.mjs']);
  console.log(state || active ? `Aborted ${state?.id || active.id}; no results row written.` : 'Nothing to abort.');
}

else if (cmd === 'report') {
  const latest = Object.values(Object.fromEntries(json(RESULTS, []).map((r) => [r.id, r])));
  if (!latest.length) fail(`No results yet in ${RESULTS}.`);
  console.log('| Fault | Type | Expected | Actual | Should heal | Healed | Attempts | Heal tokens (eff.) | Heal min | Correct | Fix OK | Note |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of latest) console.log(`| ${r.id} | ${r.type} | ${r.expectedCause} | ${r.reproduced ? r.actualCause : 'not reproduced'} | ${yn(r.shouldHeal)} | ${yn(r.healed)} `
    + `| ${r.attempts} | ${short(r.tokens.heal.effective)} | ${r.minutes.heal ?? '-'} | ${r.correct ? 'yes' : 'NO'} | ${yn(r.fixOk)} | ${r.note || ''} |`);
  const healedRows = latest.filter((r) => r.healed);
  console.log(`\nCorrect: ${latest.filter((r) => r.correct).length} of ${latest.length}`);
  console.log(`Fix OK (checked by hand): ${healedRows.filter((r) => r.fixOk === true).length} of ${healedRows.length} healed (${healedRows.filter((r) => r.fixOk == null).length} not checked yet)`);
  for (const { id, repeat: p } of latest.filter((x) => x.repeat)) {
    console.log(`${id} vs ${p.of}: found ${p.of}'s fix in memory: ${yn(p.foundInMemory)}; attempts ${p.attempts[p.of]} -> ${p.attempts[id]}; `
      + `heal tokens ${short(p.healTokensEffective[p.of])} -> ${short(p.healTokensEffective[id])}; minutes ${p.healMinutes[p.of]} -> ${p.healMinutes[id]}`);
  }
}
else fail('Usage: node tools/run-fault.mjs check-all [ids...] [--repeat N] | start <id> | record <id> | abort | report');
