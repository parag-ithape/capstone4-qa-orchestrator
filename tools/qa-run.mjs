#!/usr/bin/env node
// Keeps every run in its own timestamped folder, so nothing is overwritten.
//
//   qa-runs/<KEY>/analysis/<timestamp>/     01-requirements.md, 02-test-cases.md, sources/   (phases 1-2)
//   qa-runs/<KEY>/executions/<timestamp>/   03-run-results.md, 04-heal-report.md, report/, traces/   (phases 3-4)
//   qa-runs/<KEY>/LATEST.json               which analysis and execution are current
//   qa-runs/<KEY>/history.md                one line per run
//
// Usage:
//   node tools/qa-run.mjs start analysis  <KEY>            new analysis folder, prints its path
//   node tools/qa-run.mjs start execution <KEY>            new execution folder (linked to the latest analysis), prints its path
//   node tools/qa-run.mjs path  analysis|execution <KEY> [timestamp]   prints the latest (or given) folder
//   node tools/qa-run.mjs finish execution <KEY>           copies the Playwright report, results, JUnit XML and failure traces into the
//                                                          latest execution, then writes summary.html and refreshes test-cases/<KEY>.xlsx
//   node tools/qa-run.mjs phase <name> <KEY> start|end     records when a phase starts/ends in run.json (for token usage);
//                                                          <name> = requirements | testcases | automation | healing.
//                                                          'start analysis' and 'start execution' start requirements / automation themselves.
//                                                          On 'end' the token usage, reports and qa-runs/dashboard.html are refreshed.
// QA_EVAL=<fault id> on 'start execution' marks the run as a self-healing eval run ("eval" in run.json, see tools/run-fault.mjs).
// Eval runs add no line to history.md and don't refresh test-cases/<KEY>.xlsx or the dashboard.
import { mkdir, readFile, writeFile, readdir, cp, access, appendFile } from 'node:fs/promises';
import path from 'node:path';
import { execSync, execFileSync } from 'node:child_process';

const ROOT = 'qa-runs';
const [cmd, kind, key, stamp] = process.argv.slice(2);
const KINDS = { analysis: 'analysis', execution: 'executions' };
const PHASE_KIND = { requirements: 'analysis', testcases: 'analysis', automation: 'execution', healing: 'execution' };
const okPhase = cmd === 'phase' && PHASE_KIND[kind] && ['start', 'end'].includes(stamp);
if (!(okPhase || (['start', 'path', 'finish'].includes(cmd) && KINDS[kind])) || !key) {
  console.error('Usage: node tools/qa-run.mjs start|path|finish analysis|execution <KEY> [timestamp]\n'
    + '       node tools/qa-run.mjs phase requirements|testcases|automation|healing <KEY> start|end');
  process.exit(1);
}

const exists = (p) => access(p).then(() => true, () => false);
const storyDir = path.join(ROOT, key);
const latestFile = path.join(storyDir, 'LATEST.json');
const readJson = async (f, fallback) => (await exists(f) ? JSON.parse(await readFile(f, 'utf8')) : fallback);
const writeJson = (f, data) => writeFile(f, JSON.stringify(data, null, 2) + '\n');
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const timestamp = () =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
const tool = (command) => { try { return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

async function folderFor(kindName, given) {
  const base = path.join(storyDir, KINDS[kindName]);
  if (given) {
    const dir = path.join(base, given);
    if (!(await exists(dir))) throw new Error(`No ${kindName} run ${given} in ${base}`);
    return dir;
  }
  const latest = (await readJson(latestFile, {}))[kindName];
  if (latest && (await exists(path.join(base, latest)))) return path.join(base, latest);
  const all = (await readdir(base).catch(() => [])).sort();
  if (!all.length) throw new Error(`No ${kindName} run yet for ${key}. Start one with: node tools/qa-run.mjs start ${kindName} ${key}`);
  return path.join(base, all.at(-1));
}

// The human gate: a phase starts only if the previous phase's file says "Status: APPROVED" (any case).
// A missing file is allowed (e.g. phase 2 from existing test cases has no 01-requirements.md).
async function requireApproved(dir, file) {
  const text = await readFile(path.join(dir, file), 'utf8').catch(() => null);
  if (text !== null && !/^Status:\s*APPROVED\b/im.test(text))
    throw new Error(`${path.join(dir, file)} is not approved. A human reviews it and sets "Status: APPROVED" first.`);
}

try {
  if (cmd === 'start') {
    if (kind === 'execution' && process.env.QA_TESTS_ONLY !== '1') {
      const analysis = await folderFor('analysis').catch(() => '');
      if (analysis) await requireApproved(analysis, '02-test-cases.md');
    }
    // Two runs in the same second get -2, -3, ... so they never share a folder.
    let ts = timestamp();
    for (let n = 2; await exists(path.join(storyDir, KINDS[kind], ts)); n++) ts = `${timestamp()}-${n}`;
    const dir = path.join(storyDir, KINDS[kind], ts);
    await mkdir(kind === 'analysis' ? path.join(dir, 'sources') : dir, { recursive: true });
    const run = {
      key,
      type: kind,
      started: now.toISOString(),
      by: process.env.USER || process.env.USERNAME || '',
      phases: { [kind === 'analysis' ? 'requirements' : 'automation']: { start: now.toISOString() } },
      baseUrl: process.env.BASE_URL || (await readFile('.env', 'utf8').catch(() => '')).match(/^BASE_URL=(.*)$/m)?.[1] || '',
    };
    if (kind === 'execution') {
      // Test runs started without phases 1-2 (e.g. npm run qa:run) have no analysis to point to.
      run.analysis = await folderFor('analysis').then((d) => path.basename(d), () => '');
      run.playwright = tool('npx playwright --version');
      run.browser = process.env.BROWSER || 'chromium';
    }
    // Tests-only runs (npm run qa:run) keep their own folder but don't replace the reviewed run in LATEST.json.
    const testsOnly = kind === 'execution' && process.env.QA_TESTS_ONLY === '1';
    if (testsOnly) run.mode = 'tests-only';
    if (kind === 'execution' && process.env.QA_EVAL) run.eval = process.env.QA_EVAL;
    await writeJson(path.join(dir, 'run.json'), run);
    if (!testsOnly) await writeJson(latestFile, { ...(await readJson(latestFile, {})), [kind]: ts });
    if (!(await exists(path.join(storyDir, 'history.md')))) {
      await writeFile(path.join(storyDir, 'history.md'), `# Run history: ${key}\n\n| Started | Type | Folder | Result |\n|---|---|---|---|\n`);
    }
    if (kind === 'analysis') await appendFile(path.join(storyDir, 'history.md'), `| ${ts} | analysis | analysis/${ts} | |\n`);
    console.log(dir);
  }

  if (cmd === 'phase') {
    const dir = await folderFor(PHASE_KIND[kind]);
    if (stamp === 'start' && kind === 'testcases') await requireApproved(dir, '01-requirements.md');
    if (stamp === 'start' && kind === 'healing') await requireApproved(dir, '03-run-results.md');
    const runFile = path.join(dir, 'run.json');
    const run = await readJson(runFile, {});
    run.phases = run.phases || {};
    run.phases[kind] = { ...(run.phases[kind] || {}), [stamp]: now.toISOString() };
    await writeJson(runFile, run);
    if (stamp === 'end') {
      // Refresh token usage, then the reports that show it.
      const scripts = ['tools/token-usage.mjs', ...(PHASE_KIND[kind] === 'execution' ? ['tools/run-summary.mjs'] : []),
        ...(run.eval ? [] : ['tools/export-test-cases.mjs', 'tools/dashboard.mjs'])];
      for (const script of scripts) {
        try { execFileSync('node', [script, key], { stdio: ['ignore', 'ignore', 'ignore'] }); } catch { /* reports are optional here */ }
      }
    }
    console.log(`${kind} ${stamp}: ${dir}`);
  }

  if (cmd === 'path') console.log(await folderFor(kind, stamp));

  if (cmd === 'finish') {
    if (kind !== 'execution') throw new Error('finish only applies to execution runs');
    const dir = await folderFor('execution', stamp);
    const resultsFile = process.env.PW_JSON_OUTPUT || 'test-results/results.json';
    if (await exists('playwright-report')) await cp('playwright-report', path.join(dir, 'report'), { recursive: true });
    if (await exists(resultsFile)) await cp(resultsFile, path.join(dir, 'results.json'));
    if (await exists('test-results/junit.xml')) await cp('test-results/junit.xml', path.join(dir, 'junit.xml'));
    // Failure evidence (screenshots, traces, videos) from test-results/, one folder per failed test.
    for (const name of await readdir('test-results').catch(() => [])) {
      if (name.endsWith('.json') || name.endsWith('.xml')) continue;
      await cp(path.join('test-results', name), path.join(dir, 'traces', name), { recursive: true });
    }
    const results = await readJson(path.join(dir, 'results.json'), null);
    const stats = results?.stats || {};
    const summary = { passed: stats.expected ?? 0, failed: stats.unexpected ?? 0, flaky: stats.flaky ?? 0, skipped: stats.skipped ?? 0 };
    const runFile = path.join(dir, 'run.json');
    await writeJson(runFile, { ...(await readJson(runFile, {})), finished: new Date().toISOString(), result: summary });
    const evalRun = (await readJson(runFile, {})).eval;
    if (!evalRun) await appendFile(path.join(storyDir, 'history.md'),
      `| ${path.basename(dir)} | execution | executions/${path.basename(dir)} | ${summary.passed} passed, ${summary.failed} failed${(await readJson(runFile, {})).mode === 'tests-only' ? ' (tests only)' : ''} |\n`);
    // Reports: the one-page summary, and the Excel file with the latest automated results.
    const testsOnly = (await readJson(runFile, {})).mode === 'tests-only';
    const steps = [
      ...(testsOnly ? [] : [['tools/token-usage.mjs', key]]),
      ['tools/run-summary.mjs', key, path.basename(dir)],
      ...(evalRun ? [] : [['tools/export-test-cases.mjs', key], ['tools/dashboard.mjs']]),
    ];
    for (const args of steps) {
      try { execFileSync('node', args, { stdio: ['ignore', 'ignore', 'inherit'] }); } catch { console.error(`(${args[0]} did not finish; run it by hand)`); }
    }
    console.log(dir);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
