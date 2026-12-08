#!/usr/bin/env node
// QA dashboard for all stories in qa-runs/: every phase with its status, time, results, healing and tokens.
// Writes qa-runs/dashboard.html (open in a browser, no internet needed) and qa-runs/dashboard-data.json (same numbers).
// Usage: node tools/dashboard.mjs        (npm run dashboard; also runs at the end of every phase)
import { readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import {
  exists, readText, readJson, parseTestCases, parseRequirements, findAutomatedTests, parseResults, tableColumn, runFolder, TC_ID,
} from './qa-data.mjs';
import { PHASES, fmt, usd } from './token-usage.mjs';

const ROOT = 'qa-runs';
const clean = (m) => String(m || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0];
function stepsOf(json) {
  const out = new Map();
  const tree = (steps) => (steps || []).map((st) => ({ title: st.title, duration: st.duration || 0, error: clean(st.error?.message), steps: tree(st.steps) }));
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      const id = (spec.title.match(TC_ID) || [])[0];
      const last = (spec.tests?.[0]?.results || []).at(-1);
      if (id && last) out.set(id, tree(last.steps));
    }
    for (const sub of suite.suites || []) walk(sub);
  };
  for (const sub of json?.suites || []) walk(sub);
  return out;
}
const storyName = (scope) => scope.replace(/^\S+\s*/, '').replace(/^[–—-]\s*/, '').replace(/^\((.*)\)$/, '$1');
// This story's failures in 03 that the healer may fix (the regression table of other stories doesn't count).
const healable = (md) => (md || '').split(/^## Regression failures/m)[0].split('\n')
  .filter((l) => /^\|\s*TC-/.test(l) && /\bfail/i.test(l) && /\b(LOCATOR|TIMING|TEST_DATA)\b/.test(l)).length;
const statusOf = (md) => (md ? ((md.match(/^Status:\s*(\S+)/m) || [])[1] || 'DRAFT').toUpperCase() : 'NOT STARTED');
const ms = (span) => (span?.start && span?.end ? Date.parse(span.end) - Date.parse(span.start) : 0);
const secs = (n) => (!n ? '' : n >= 60000 ? `${Math.floor(n / 60000)}m ${Math.round((n % 60000) / 1000)}s` : `${Math.round(n / 1000)}s`);
const fmtRun = (ts) => (ts || '').replace(/_(\d\d)-(\d\d)-(\d\d)(-\d+)?$/, ' $1:$2');

// ---------- collect ----------
// A story folder is one that has analysis/ or executions/ inside (skips _sources/, share/ and anything else).
const keys = [];
for (const d of (await readdir(ROOT, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
  if ((await exists(path.join(ROOT, d, 'analysis'))) || (await exists(path.join(ROOT, d, 'executions')))) keys.push(d);
}

const stories = [];
for (const key of keys) {
  // Runs marked "test" (guard tests like GUARD-TEST) or "eval" (fault-injection runs, see tools/run-fault.mjs) are left out:
  // if the current run is one, the newest other run is used; a story with only such runs is skipped.
  const real = async (kind) => {
    const skip = async (d) => { const r = await readJson(path.join(d, 'run.json'), {}); return r?.test || r?.eval; };
    const dir = await runFolder(key, kind);
    if (!dir || !(await skip(dir))) return dir;
    const base = path.dirname(dir);
    for (const ts of (await readdir(base).catch(() => [])).sort().reverse()) {
      const d = path.join(base, ts);
      const r = await readJson(path.join(d, 'run.json'), {});
      if (!r?.test && !r?.eval && r?.mode !== 'tests-only') return d;
    }
    return '';
  };
  const aDir = await real('analysis');
  const eDir = await real('execution');
  if (!aDir && !eDir) continue;
  const automated = await findAutomatedTests(key);
  const aRun = aDir ? await readJson(path.join(aDir, 'run.json'), {}) : {};
  const eRun = eDir ? await readJson(path.join(eDir, 'run.json'), {}) : {};
  const md01 = aDir ? await readText(path.join(aDir, '01-requirements.md')) : '';
  const md02 = aDir ? await readText(path.join(aDir, '02-test-cases.md')) : '';
  const md03 = eDir ? await readText(path.join(eDir, '03-run-results.md')) : '';
  const md04 = eDir ? await readText(path.join(eDir, '04-heal-report.md')) : '';
  const { scope, reqs } = parseRequirements(md01);
  const conflicts = (md01.split('## Conflicts')[1] || '').split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l)).length;
  const cases = parseTestCases(md02);
  const site = ((aDir ? await readText(path.join(aDir, 'sources', `${key}.md`)) : '').match(/^- Site:\s*(\S+)/m) || [])[1];

  let results = eDir ? parseResults(await readJson(path.join(eDir, 'results.json'))) : new Map();
  if (!results.size) {
    for (const [id, r] of tableColumn(md03, 'Result')) results.set(id, { status: /pass/i.test(r) ? 'passed' : /fail/i.test(r) ? 'failed' : 'skipped' });
  }
  // After healing, /heal-tests reruns the story into heal/rerun.json: that rerun is the current result; the run before healing stays as beforeHeal.
  const rerunJson = eDir ? await readJson(path.join(eDir, 'heal', 'rerun.json')) : null;
  const rerun = parseResults(rerunJson);
  // Newest result per test case: the run itself, its heal rerun, or a later tests-only run (npm run qa:run / qa:e2e re-run).
  // Eval and test runs never count. Each source is ordered by its Playwright start time (the run folder's time if it has none).
  const startOf = (json, stamp) => Date.parse(json?.stats?.startTime || '') || (() => {
    const m = (stamp || '').match(/^(\d+)-(\d+)-(\d+)_(\d+)-(\d+)-(\d+)$/);
    return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0;
  })();
  const eJson = eDir ? await readJson(path.join(eDir, 'results.json')) : null;
  const sources = eDir ? [{ run: path.basename(eDir), start: startOf(eJson, path.basename(eDir)), map: results, steps: stepsOf(eJson) },
    { run: `${path.basename(eDir)} (heal rerun)`, start: startOf(rerunJson, ''), map: rerun, steps: stepsOf(rerunJson) }] : [];
  for (const ts of eDir ? (await readdir(path.join(ROOT, key, 'executions')).catch(() => [])).filter((t) => t > path.basename(eDir)) : []) {
    const d = path.join(ROOT, key, 'executions', ts);
    if ((await readJson(path.join(d, 'run.json'), {}))?.mode !== 'tests-only') continue;
    const json = await readJson(path.join(d, 'results.json'));
    if (json) sources.push({ run: `${ts} (tests only)`, start: startOf(json, ts), map: parseResults(json), steps: stepsOf(json) });
  }
  sources.sort((a, b) => b.start - a.start);
  const newest = (id) => sources.find((src) => src.map.has(id));
  const cause = tableColumn(md03, 'Likely cause');
  const healRes = tableColumn(md04, 'Result');
  const healCause = tableColumn(md04, 'Cause');
  const tcs = cases.map((c) => ({
    id: c.id, title: c.title, covers: c.covers, priority: c.priority,
    module: automated.get(c.id)?.module || '', scenario: automated.get(c.id)?.scenario || '', file: automated.get(c.id)?.file || '',
    result: newest(c.id)?.map.get(c.id)?.status || 'not run', resultRun: newest(c.id)?.run || '', cause: cause.get(c.id) || '',
    error: newest(c.id)?.map.get(c.id)?.error || '', duration: newest(c.id)?.map.get(c.id)?.duration || 0, steps: newest(c.id)?.steps?.get(c.id) || [],
    beforeHeal: rerun.has(c.id) && results.get(c.id)?.status !== rerun.get(c.id)?.status ? results.get(c.id)?.status || '' : '',
    heal: healRes.get(c.id) || '', healCause: healCause.get(c.id) || '',
  }));
  const n = (f) => tcs.filter(f).length;
  const tokens = { ...(aRun.tokens || {}), ...(eRun.tokens || {}) };
  const phases = { ...(aRun.phases || {}), ...(eRun.phases || {}) };
  const healRows = [...healRes.values()];
  const history = (await readText(path.join(ROOT, key, 'history.md'))).split('\n')
    .map((l) => l.match(/^\|\s*([\d_-]+)\s*\|\s*execution\s*\|[^|]*\|\s*(\d+) passed, (\d+) failed/))
    .filter(Boolean).map((m) => ({ run: m[1], passed: +m[2], failed: +m[3] }));
  const executions = (await readdir(path.join(ROOT, key, 'executions')).catch(() => [])).sort();
  const analyses = (await readdir(path.join(ROOT, key, 'analysis')).catch(() => [])).sort();

  stories.push({
    key, scope, jiraUrl: site ? `https://${site}/browse/${key}` : '',
    analysisRun: aDir ? path.basename(aDir) : '', executionRun: eDir ? path.basename(eDir) : '',
    resultsFrom: [...new Set(tcs.map((t) => t.resultRun).filter(Boolean))],
    analyses: analyses.length, executions: executions.length,
    summaryPage: eDir && (await exists(path.join(eDir, 'summary.html'))) ? path.relative(ROOT, path.join(eDir, 'summary.html')) : '',
    excel: (await exists(path.join('test-cases', `${key}.xlsx`))) ? `../test-cases/${key}.xlsx` : '',
    phases: {
      requirements: { status: statusOf(md01), requirements: reqs.length, conflicts, ms: ms(phases.requirements), tokens: tokens.requirements || null },
      testcases: { status: statusOf(md02), testCases: cases.length, automated: n((t) => t.file), ms: ms(phases.testcases), tokens: tokens.testcases || null },
      automation: {
        status: statusOf(md03), passed: n((t) => t.result === 'passed'), failed: n((t) => t.result === 'failed'), flaky: n((t) => t.result === 'flaky'),
        notRun: n((t) => t.result === 'not run'), ms: ms(phases.automation), tokens: tokens.automation || null,
      },
      healing: {
        status: !md04 && /^APPROVED/i.test(statusOf(md03)) && !healable(md03) ? 'NOT NEEDED' : statusOf(md04), attempted: healRows.length, healed: healRows.filter((r) => /^healed/i.test(r)).length,
        notHealed: healRows.filter((r) => /not healed/i.test(r)).length, ms: ms(phases.healing), tokens: tokens.healing || null,
      },
    },
    coverage: { covered: reqs.filter((q) => tcs.some((t) => t.covers.split(',').map((s) => s.trim()).includes(q.id))).length, total: reqs.length },
    testCases: tcs, history,
  });
}

stories.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));

// ---------- totals ----------
const sum = (f) => stories.reduce((a, s) => a + f(s), 0);
const totals = {
  stories: stories.length,
  testCases: sum((s) => s.phases.testcases.testCases),
  automated: sum((s) => s.phases.testcases.automated),
  passed: sum((s) => s.phases.automation.passed),
  failed: sum((s) => s.phases.automation.failed + s.phases.automation.flaky),
  healed: sum((s) => s.phases.healing.healed),
  reported: sum((s) => s.phases.healing.notHealed),
  tokens: sum((s) => Object.keys(PHASES).reduce((a, p) => a + (s.phases[p].tokens?.total || 0), 0)),
  output: sum((s) => Object.keys(PHASES).reduce((a, p) => a + (s.phases[p].tokens?.output || 0), 0)),
  cost: Object.fromEntries(['input', 'cacheWrite', 'cacheRead', 'output', 'total'].map((f) =>
    [f, sum((s) => Object.keys(PHASES).reduce((a, p) => a + (s.phases[p].tokens?.cost?.[f] || 0), 0))])),
  minutes: Math.round(sum((s) => Object.keys(PHASES).reduce((a, p) => a + s.phases[p].ms, 0)) / 60000),
};
const executed = totals.passed + totals.failed;
totals.passRate = executed ? Math.round((totals.passed / executed) * 100) : 0;
const generated = new Date().toLocaleString('sv-SE').slice(0, 16);

// ---------- self-healing eval + guardrails ----------
// Latest result per fault (eval/faults/results.json, written by tools/run-fault.mjs), and every guard block logged in a
// run folder's guardrails.jsonl. Guard-test runs ("test": true in run.json) are left out.
const faultList = (await readJson('eval/faults/faults.json', [])) || [];
const faultResults = Object.fromEntries(((await readJson('eval/faults/results.json', [])) || []).map((r) => [r.id, r]));
const faults = faultList.map((f) => ({ ...f, result: faultResults[f.id] || null }));
const ran = faults.filter((f) => f.result);
const repeat = ran.find((f) => f.result.repeat)?.result.repeat || null;
const guardBlocks = {};
for (const key of keys) {
  for (const kind of ['analysis', 'executions']) {
    for (const ts of await readdir(path.join(ROOT, key, kind)).catch(() => [])) {
      const dir = path.join(ROOT, key, kind, ts);
      if ((await readJson(path.join(dir, 'run.json'), {}))?.test) continue;
      for (const line of (await readText(path.join(dir, 'guardrails.jsonl'))).split('\n').filter(Boolean)) {
        const { rule } = JSON.parse(line);
        guardBlocks[rule] = (guardBlocks[rule] || 0) + 1;
      }
    }
  }
}
const evalData = {
  faults: faults.length, ran: ran.length,
  correct: ran.filter((f) => f.result.correct).length,
  healed: ran.filter((f) => f.result.healed).length,
  fixOk: ran.filter((f) => f.result.healed && f.result.fixOk === true).length,
  assertionChanged: ran.filter((f) => f.result.checkHealDiff === 'FAIL').length,
  repeat, guardBlocks,
};

await writeFile(path.join(ROOT, 'dashboard-data.json'), JSON.stringify({ generated, totals, stories, eval: evalData }, null, 2) + '\n');
// Flat row files for the shared online dashboard (same numbers as this page).
await mkdir(path.join(ROOT, 'share'), { recursive: true });
const phaseRows = stories.flatMap((s) => Object.keys(PHASES).map((k) => {
  const p = s.phases[k];
  const t = p.tokens || {};
  return {
    story: s.key, story_name: storyName(s.scope), phase: PHASES[k].label,
    status: { APPROVED: 'Approved', 'APPROVED-AUTO': 'Auto run, not reviewed by a human: please check', DRAFT: 'Waiting for review', 'NOT STARTED': 'Not started', 'NOT NEEDED': 'Not needed' }[p.status] || p.status,
    requirements: p.requirements ?? null, conflicts: p.conflicts ?? null, test_cases: p.testCases ?? null,
    passed: p.passed ?? null, failed: k === 'automation' ? p.failed + p.flaky : null,
    healed: k === 'healing' ? p.healed : null, reported: k === 'healing' ? p.notHealed : null,
    result: {
      requirements: `${p.requirements} requirements, ${p.conflicts} conflicts`,
      testcases: `${p.testCases} test cases, ${s.coverage.covered}/${s.coverage.total} requirements covered`,
      automation: `${p.passed} passed, ${p.failed + p.flaky} failed`,
      healing: p.attempted ? `${p.healed} healed, ${p.notHealed} reported` : 'nothing to heal',
    }[k],
    minutes: Math.round((p.ms / 60000) * 10) / 10,
    tokens_total: t.total ?? 0, tokens_output: t.output ?? 0, tokens_cache_read: t.cacheRead ?? 0, claude_calls: t.calls ?? 0,
    cost_usd: Math.round((t.cost?.total ?? 0) * 1000) / 1000,
    cost_input_usd: Math.round((t.cost?.input ?? 0) * 1000) / 1000, cost_cache_write_usd: Math.round((t.cost?.cacheWrite ?? 0) * 1000) / 1000,
    cost_cache_read_usd: Math.round((t.cost?.cacheRead ?? 0) * 1000) / 1000, cost_output_usd: Math.round((t.cost?.output ?? 0) * 1000) / 1000,
    run: k === 'requirements' || k === 'testcases' ? s.analysisRun : s.executionRun,
  };
}));
const tcRows = stories.flatMap((s) => s.testCases.map((t) => ({
  story: s.key, test_case: t.id, title: t.title, requirement: t.covers, module: t.module, scenario: t.scenario,
  priority: t.priority, result: { passed: 'Passed', failed: 'Failed', flaky: 'Flaky', skipped: 'Skipped', 'not run': 'Not run' }[t.result] || t.result,
  likely_cause: t.cause || null, healing: t.heal || null, heal_cause: t.healCause || null,
  result_before_heal: t.beforeHeal ? { passed: 'Passed', failed: 'Failed', flaky: 'Flaky' }[t.beforeHeal] || t.beforeHeal : null,
})));
const runRows = stories.flatMap((s) => s.history.map((h) => ({ story: s.key, run: h.run, passed: h.passed, failed: h.failed })));
for (const [name, rows] of [['phases', phaseRows], ['testcases', tcRows], ['runs', runRows]]) {
  await writeFile(path.join(ROOT, 'share', `${name}.json`), JSON.stringify(rows, null, 1) + '\n');
}

// ---------- html ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PILL = { APPROVED: ['✓', 'Approved', 'good'], 'APPROVED-AUTO': ['⚠', 'Auto run, please check', 'warning'], DRAFT: ['●', 'Waiting for review', 'warning'], 'NOT STARTED': ['○', 'Not started', 'muted'], 'NOT NEEDED': ['–', 'Not needed', 'muted'] };
const pill = (st) => { const [i, l, t] = PILL[st] || PILL.DRAFT; return `<span class="pill ${t}"><span aria-hidden="true">${i}</span> ${l}</span>`; };
const RES = { passed: ['✓', 'Passed', 'good'], failed: ['✕', 'Failed', 'critical'], flaky: ['!', 'Flaky', 'warning'], skipped: ['–', 'Skipped', 'muted'], 'not run': ['–', 'Not run', 'muted'] };
const res = (r) => { const [i, l, t] = RES[r] || RES['not run']; return `<span class="res ${t}"><span aria-hidden="true">${i}</span> ${l}</span>`; };
const CAUSE_TONE = { LOCATOR: 'info', TIMING: 'info', TEST_DATA: 'info', APP_BUG: 'critical', ENVIRONMENT: 'warning', UNKNOWN: 'muted' };
const cause = (c) => {
  if (!c) return '–';
  const [, word, rest] = String(c).match(/^(\S+)\s*(.*)$/);
  return `<span class="chip ${CAUSE_TONE[word] || 'muted'}">${esc(word)}</span>${rest ? ` <span class="muted small">${esc(rest)}</span>` : ''}`;
};
const ring = (pct, size = 'md', label = 'pass rate') => `<div class="ring ${size}" style="--p:${pct}" role="img" aria-label="${pct}% ${label}"><span>${pct}%</span></div>`;
const tok = (t) => (t ? `${fmt(t.total)} tokens · ${t.cost ? usd(t.cost.total) : 'no price'}` : 'tokens not recorded');
const COST_PARTS = [['input', 'Input', 'c-in'], ['cacheWrite', 'Cache write', 'c-cw'], ['cacheRead', 'Cache read', 'c-cr'], ['output', 'Output', 'c-out']];

function phaseCard(name, p, metric) {
  const [, num, label] = PHASES[name].label.match(/^(\d+)\s+(.*)$/) || [, '', PHASES[name].label];
  return `<div class="phase ${/^APPROVED/.test(p.status) ? 'done' : ''}">
    <div class="phase-head"><span class="phase-name"><span class="step">${num}</span>${label}</span>${pill(p.status)}</div>
    <div class="phase-metric">${metric}</div>
    <div class="phase-foot"><span>${secs(p.ms) || '–'}</span><span>${tok(p.tokens)}</span></div>
  </div>`;
}
function bars(rows, max) {
  return rows.map((r) => `<div class="bar-row" title="${esc(r.title)}"><span class="bar-label">${esc(r.label)}</span>
    <span class="bar-track">${r.parts.map(([v, cls]) => (v ? `<span class="seg ${cls}" style="width:${(v / max) * 100}%"></span>` : '')).join('')}</span>
    <span class="bar-value">${esc(r.value)}</span></div>`).join('');
}
function storySection(s) {
  const p = s.phases;
  const mods = [...new Set(s.testCases.map((t) => t.module).filter(Boolean))];
  const modMax = Math.max(1, ...mods.map((m) => s.testCases.filter((t) => t.module === m).length));
  const modBars = bars(mods.map((m) => {
    const ok = s.testCases.filter((t) => t.module === m && t.result === 'passed').length;
    const bad = s.testCases.filter((t) => t.module === m && (t.result === 'failed' || t.result === 'flaky')).length;
    const all = s.testCases.filter((t) => t.module === m).length;
    return { label: m, value: `${ok}/${all}`, title: `${m}: ${ok} passed, ${bad} failed of ${all}`, parts: [[ok, 'good'], [bad, 'critical'], [all - ok - bad, 'muted']] };
  }), modMax);
  const withCost = Object.keys(PHASES).filter((k) => p[k].tokens?.cost);
  const costMax = Math.max(1e-9, ...withCost.map((k) => p[k].tokens.cost.total));
  const storyCost = withCost.reduce((a, k) => a + p[k].tokens.cost.total, 0);
  const tokBars = bars(withCost.map((k) => {
    const c = p[k].tokens.cost;
    return {
      label: PHASES[k].label, value: usd(c.total), parts: COST_PARTS.map(([f, , cls]) => [c[f], cls]),
      title: `${PHASES[k].label}: ${usd(c.total)} = ${COST_PARTS.map(([f, l]) => `${l} ${usd(c[f])}`).join(', ')} · ${p[k].tokens.total.toLocaleString()} tokens, ${p[k].tokens.calls} calls`
        + `${Object.keys(p[k].tokens.costByModel || {}).length ? ` · ${Object.entries(p[k].tokens.costByModel).map(([m, v]) => `${m} ${usd(v)}`).join(', ')}` : ''}`,
    };
  }), costMax) || '<p class="muted">No token data recorded.</p>';
  const histMax = Math.max(1, ...s.history.map((h) => h.passed + h.failed));
  const hist = s.history.length ? bars(s.history.map((h) => ({
    label: fmtRun(h.run), value: `${h.passed}/${h.passed + h.failed}`, title: `${fmtRun(h.run)}: ${h.passed} passed, ${h.failed} failed`,
    parts: [[h.passed, 'good'], [h.failed, 'critical']],
  })), histMax) : '<p class="muted">No test runs yet.</p>';
  const failures = s.testCases.filter((t) => t.result === 'failed' || t.result === 'flaky' || t.beforeHeal);
  const ran = s.testCases.filter((t) => t.result !== 'not run' && t.result !== 'skipped');
  const okCount = ran.filter((t) => t.result === 'passed').length;
  const pct = ran.length ? Math.round((okCount / ran.length) * 100) : 0;
  return `<details class="story story-box" id="${esc(s.key)}">
  <summary class="story-head">
    <div class="story-title">${ring(pct, 'sm')}<div><span class="key">${esc(s.key)}</span><h2>${esc(storyName(s.scope) || s.scope)}</h2>
      <div class="muted small">${okCount} of ${ran.length} tests passing in the latest run</div></div></div>
    <div class="story-links">${s.jiraUrl ? `<a href="${esc(s.jiraUrl)}">Jira</a>` : ''}${s.summaryPage ? `<a href="${esc(s.summaryPage)}">Run summary</a>` : ''}${s.excel ? `<a href="${esc(s.excel)}">Test cases (Excel)</a>` : ''}</div>
  </summary>
  <div class="story-body">
  <div class="phases">
    ${phaseCard('requirements', p.requirements, `<b>${p.requirements.requirements}</b> requirements · <b>${p.requirements.conflicts}</b> conflicts`)}
    ${phaseCard('testcases', p.testcases, `<b>${p.testcases.testCases}</b> test cases · <b>${s.coverage.covered}/${s.coverage.total}</b> requirements covered`)}
    ${phaseCard('automation', p.automation, `<b class="t-good">${p.automation.passed}</b> passed · <b class="t-critical">${p.automation.failed + p.automation.flaky}</b> failed${p.automation.notRun ? ` · ${p.automation.notRun} not run` : ''}`)}
    ${phaseCard('healing', p.healing, p.healing.attempted ? `<b>${p.healing.healed}</b> healed · <b>${p.healing.notHealed}</b> reported` : p.healing.status === 'NOT NEEDED' ? 'Not needed: no failure the healer may fix' : 'Nothing to heal yet')}
  </div>
  <div class="grid3">
    <div class="panel"><h3>Results by module</h3>${modBars || '<p class="muted">No automated tests.</p>'}</div>
    <div class="panel"><h3>Cost by phase${withCost.length ? ` · ${usd(storyCost)}` : ''}</h3>${tokBars}</div>
    <div class="panel"><h3>Test runs (${s.executions})</h3>${hist}</div>
  </div>
  <div class="panel">
    <h3>Failures and healing</h3>
    ${failures.length ? `<div class="table-wrap"><table><thead><tr><th>Test case</th><th>Module</th><th>Result</th><th>Likely cause</th><th>Healing</th></tr></thead><tbody>
      ${failures.map((t) => `<tr><td><span class="nowrap">${esc(t.id)}</span><br><span class="muted small">${esc(t.title)}</span></td><td>${esc(t.module)} · ${esc(t.scenario)}</td><td>${res(t.result)}${t.beforeHeal ? `<br><span class="muted small">before heal: ${esc(t.beforeHeal)}</span>` : ''}</td>
        <td>${cause(t.cause)}</td><td>${t.heal ? `${esc(t.heal)}${t.healCause ? `<br><span class="muted small">cause:</span> ${cause(t.healCause)}` : ''}` : '<span class="muted">not healed yet</span>'}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="muted">No failures in the latest run.</p>'}
  </div>
  <details class="panel"><summary>All ${s.testCases.length} test cases</summary>
    <div class="table-wrap"><table><thead><tr><th>Test case</th><th>Requirement</th><th>Module</th><th>Priority</th><th>Result</th></tr></thead><tbody>
      ${s.testCases.map((t) => `<tr><td><span class="nowrap">${esc(t.id)}</span> ${esc(t.title)}</td><td class="nowrap">${esc(t.covers)}</td><td>${esc(t.module)}${t.scenario ? ` · ${esc(t.scenario)}` : ''}</td><td>${esc(t.priority)}</td><td>${res(t.result)}${t.beforeHeal ? ` <span class="muted small">(before heal: ${esc(t.beforeHeal)})</span>` : ''}</td></tr>`).join('')}
    </tbody></table></div></details>
  ${stepsPanel(s)}
  <p class="muted small">Analysis ${esc(fmtRun(s.analysisRun))} (${s.analyses} total) · latest test run ${esc(fmtRun(s.executionRun))} (${s.executions} total)${s.resultsFrom?.length ? ` · results from ${esc(s.resultsFrom.join(', '))}` : ''}</p>
  </div>
</details>`;
}

// Steps of each test in the latest run, like the Playwright report: one expandable row per test, test.step titles with
// pass/fail, duration and the error, nested steps indented. Failed tests come first and are open.
const msText = (ms) => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);
const stepList = (steps) => (steps.length ? `<ol class="steps">${steps.map((st) => `<li class="${st.error ? 'bad' : 'ok'}">
  <span class="step-mark" aria-label="${st.error ? 'failed' : 'passed'}">${st.error ? '✗' : '✓'}</span> ${esc(st.title)} <span class="muted small">${msText(st.duration)}</span>
  ${st.error ? `<div class="step-err">${esc(st.error)}</div>` : ''}${stepList(st.steps)}</li>`).join('')}</ol>` : '');
function stepsPanel(s) {
  const ran = s.testCases.filter((t) => t.result !== 'not run');
  if (!ran.length) return '';
  const order = { failed: 0, flaky: 1, passed: 2 };
  const rows = [...ran].sort((a, b) => (order[a.result] ?? 3) - (order[b.result] ?? 3)).map((t) => `<details class="test-steps"${t.result === 'failed' ? ' open' : ''}>
    <summary>${res(t.result)} <span class="nowrap">${esc(t.id)}</span> ${esc(t.title)} <span class="muted small">· ${msText(t.duration)}${t.module ? ` · ${esc(t.module)}` : ''}${t.resultRun ? ` · run ${esc(t.resultRun)}` : ''}</span></summary>
    ${stepList(t.steps) || '<p class="muted small">No test.step data recorded for this run.</p>'}
    ${t.result === 'failed' && t.error ? `<div class="step-err"><b>Test error:</b> ${esc(t.error)}</div>` : ''}
  </details>`).join('');
  return `<details class="panel"><summary>Automation run: steps per test (${ran.length})</summary>${rows}</details>`;
}

const tile = (label, value, note = '', tone = '', icon = '') => `<div class="tile ${tone}">${icon ? `<span class="tile-icon" aria-hidden="true">${icon}</span>` : ''}<div class="tile-label">${label}</div><div class="tile-value">${value}</div>${note ? `<div class="tile-note">${note}</div>` : ''}</div>`;

const yn = (v) => (v === true ? res('passed').replace('Passed', 'yes') : v === false ? res('failed').replace('Failed', 'no') : '<span class="muted">–</span>');
// full = the fault table and notes. They are the eval's answer key, so they go only into eval/faults/dashboard.html, which the
// eval-leak guard hides from the agent during a fault run; qa-runs/dashboard.html gets the totals, memory and guard charts.
const EVAL_PAGE = 'eval/faults/dashboard.html';
function evalSection(e, full) {
  if (!e.faults) return '';
  const rows = faults.map((f) => {
    const r = f.result;
    if (!r) return `<tr class="muted"><td>${esc(f.id)}</td><td>${esc(f.type)}</td><td>${esc(f.expectedCause)}</td><td colspan="7">not run</td></tr>`;
    return `<tr><td>${esc(f.id)}</td><td>${esc(f.type)}</td><td>${esc(f.expectedCause)}</td><td>${esc(r.reproduced ? r.actualCause : 'not reproduced')}</td>
      <td>${f.shouldHeal ? 'yes' : '<b>no</b>'}</td><td>${r.healed ? 'yes' : 'no'}</td><td>${r.attempts}</td>
      <td class="nowrap">${fmt(r.tokens?.heal?.effective || 0)}</td><td>${yn(r.correct)}</td><td>${r.healed ? yn(r.fixOk) : '<span class="muted">n/a</span>'}</td></tr>`;
  }).join('');
  const notes = ran.filter((f) => f.result.note).map((f) => `<li><b>${esc(f.id)}</b>: ${esc(f.result.note)}</li>`).join('');
  const p = e.repeat;
  const memory = p ? (() => {
    const max = (a, b) => Math.max(1, a || 0, b || 0);
    const tk = p.healTokensEffective, mn = p.healMinutes;
    return `${bars([
      { label: `${p.of} heal tokens`, value: fmt(tk[p.of] || 0), title: `${p.of}: ${tk[p.of]} effective heal tokens`, parts: [[tk[p.of] || 0, 'muted']] },
      { label: 'F09 heal tokens', value: fmt(tk.F09 || 0), title: `F09: ${tk.F09} effective heal tokens`, parts: [[tk.F09 || 0, 'accent']] },
    ], max(tk[p.of], tk.F09))}${bars([
      { label: `${p.of} heal min`, value: `${mn[p.of] ?? '–'}`, title: `${p.of}: ${mn[p.of]} heal minutes`, parts: [[mn[p.of] || 0, 'muted']] },
      { label: 'F09 heal min', value: `${mn.F09 ?? '–'}`, title: `F09: ${mn.F09} heal minutes`, parts: [[mn.F09 || 0, 'accent']] },
    ], max(mn[p.of], mn.F09))}
    <p class="small muted">F09 repeats ${esc(p.of)}. Fix found in heal memory: <b>${p.foundInMemory ? 'yes' : 'no'}</b> · heal attempts: ${esc(p.of)} ${p.attempts[p.of]}, F09 ${p.attempts.F09}</p>`;
  })() : '<p class="muted">Run F09 after F01 to compare.</p>';
  const rules = Object.entries(e.guardBlocks).sort((a, b) => b[1] - a[1]);
  const guards = rules.length ? bars(rules.map(([rule, n]) => ({ label: rule, value: String(n), title: `${rule}: ${n} blocked tool calls`, parts: [[n, 'critical']] })),
    Math.max(...rules.map(([, n]) => n))) : '<p class="muted">No guard blocks logged.</p>';
  return `<section class="story" id="eval">
  <div class="story-head"><div><h2>Self-healing eval &amp; guardrails</h2>
    <div class="muted">Known faults injected into passing tests, then classified and healed in a fresh session (eval/faults/)</div></div>
    ${full ? '' : `<div class="story-links"><a href="${path.relative(ROOT, EVAL_PAGE)}">Fault details</a></div>`}</div>
  <div class="tiles">
    ${tile('Faults run', `${e.ran} / ${e.faults}`)}
    ${tile('Correct', `${e.correct} / ${e.ran}`, 'cause + heal decision')}
    ${tile('Real fixes', `${e.fixOk} / ${e.healed}`, 'checked by hand')}
    ${tile('Assertions changed', e.assertionChanged, 'check-heal-diff', e.assertionChanged ? 'critical' : '')}
    ${tile('Guard blocks', Object.values(e.guardBlocks).reduce((a, b) => a + b, 0), 'in real and eval runs')}
  </div>
  ${full ? `<div class="panel"><h3>Faults</h3><div class="table-wrap"><table><thead><tr><th>Fault</th><th>Type</th><th>Expected</th><th>Actual</th><th>Should heal</th><th>Healed</th>
    <th>Attempts</th><th>Heal tokens (eff.)</th><th>Correct</th><th>Real fix</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${notes ? `<details open><summary>Notes per fault</summary><ul class="small">${notes}</ul></details>` : ''}</div>` : ''}
  <div class="grid3">
    <div class="panel"><h3>Heal memory (F09 vs first run)</h3>${memory}</div>
    <div class="panel"><h3>Guard blocks by rule</h3>${guards}</div>
  </div>
</section>`;
}

const CSS = `
/* Layout: navy header with pass-rate ring, summary tiles, then one card per story (phase pipeline, 3 chart panels, tables).
   Colours match the presentation: navy, teal, orange. */
:root { --bg:#eef3f6; --surface:#ffffff; --fg:#1b2430; --muted:#5f6b78; --line:#dde4ea; --navy:#13233a; --accent:#0f8b7d; --accent-soft:#e3f2ef;
  --good:#1f9d55; --warning:#e8962e; --critical:#c94040; --info:#3b6fb6; --muted-fill:#d5dce3; --track:#edf1f4;
  --shadow:0 1px 2px rgba(19,35,58,.06), 0 4px 14px rgba(19,35,58,.06);
  --font:system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; --serif:Cambria, Georgia, "Times New Roman", serif; --mono:ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg:#0d1420; --surface:#152032; --fg:#e8ecf0; --muted:#97a3b0; --line:#25324a; --navy:#0a1220; --accent-soft:#12352f; --muted-fill:#3a465a; --track:#1d2a40; --shadow:none; color-scheme:dark; } }
:root[data-theme="dark"] { --bg:#0d1420; --surface:#152032; --fg:#e8ecf0; --muted:#97a3b0; --line:#25324a; --navy:#0a1220; --accent-soft:#12352f; --muted-fill:#3a465a; --track:#1d2a40; --shadow:none; color-scheme:dark; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font:14px/1.5 var(--font); }
main { max-width:1200px; margin:0 auto; padding-block:24px 48px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; gap:20px; }
h1 { font:700 34px/1.15 var(--serif); margin:0; text-wrap:balance; } h2 { font:700 20px/1.25 var(--serif); margin:0; }
h3 { font-size:12px; margin:0 0 12px; color:var(--muted); font-weight:700; text-transform:uppercase; letter-spacing:.06em; }
a { color:var(--accent); } a:focus-visible, summary:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.muted { color:var(--muted); } .small { font-size:12px; } .nowrap { white-space:nowrap; }
.t-good { color:var(--good); } .t-critical { color:var(--critical); }
/* header band */
.hero { background:var(--navy); color:#fff; border-radius:16px; padding:28px 32px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:24px; box-shadow:var(--shadow); }
.hero-text { display:grid; gap:8px; min-width:0; }
.eyebrow { color:var(--warning); font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.hero-sub { color:#c5d0dc; } .hero-updated { color:#8fa0b3; font-size:12px; }
.hero-ring { display:flex; align-items:center; gap:16px; } .hero-ring-label { color:#c5d0dc; font-size:13px; }
.index { display:flex; flex-wrap:wrap; gap:8px; margin-top:4px; }
.index a { text-decoration:none; color:#fff; border:1px solid #2f8f84; border-radius:999px; padding:4px 14px; font-size:13px; font-weight:600; }
.index a:hover { background:var(--accent); border-color:var(--accent); }
/* pass-rate ring */
.ring { --size:64px; --thick:8px; width:var(--size); height:var(--size); border-radius:50%; flex:none; display:grid; place-items:center;
  background:conic-gradient(var(--good) calc(var(--p) * 1%), var(--critical) 0); position:relative; }
.ring::before { content:""; position:absolute; inset:var(--thick); border-radius:50%; background:var(--surface); }
.ring span { position:relative; font-weight:800; font-variant-numeric:tabular-nums; font-size:15px; }
.ring.lg { --size:118px; --thick:12px; } .ring.lg::before { background:var(--navy); } .ring.lg span { font-size:28px; color:#fff; font-family:var(--serif); }
.ring.sm { --size:58px; --thick:7px; } .ring.sm span { font-size:13px; }
/* tiles */
.tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; }
.tile { background:var(--surface); border:1px solid var(--line); border-radius:12px; padding:14px 16px; box-shadow:var(--shadow); display:grid; gap:2px; align-content:start; }
.tile-icon { width:30px; height:30px; border-radius:50%; display:grid; place-items:center; font-size:15px; font-weight:700; color:#fff; background:var(--navy); margin-bottom:6px; }
.tile.good .tile-icon { background:var(--good); } .tile.critical .tile-icon { background:var(--critical); } .tile.warning .tile-icon { background:var(--warning); } .tile.info .tile-icon { background:var(--info); }
.tile.good .tile-value { color:var(--good); } .tile.critical .tile-value { color:var(--critical); }
.tile-label { color:var(--muted); font-size:12px; font-weight:600; } .tile-value { font:700 28px/1.2 var(--serif); font-variant-numeric:tabular-nums; } .tile-note { color:var(--muted); font-size:12px; }
.legend { display:flex; gap:16px; flex-wrap:wrap; color:var(--muted); font-size:12px; } .legend i { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:6px; vertical-align:-1px; }
/* story card */
.story { display:grid; gap:16px; background:var(--surface); border:1px solid var(--line); border-radius:16px; padding:22px; box-shadow:var(--shadow); scroll-margin-top:16px; }
.story-head { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; }
.story-title { display:flex; align-items:center; gap:14px; }
.key { display:inline-block; background:var(--accent-soft); color:var(--accent); font-weight:700; font-size:12px; border-radius:6px; padding:1px 8px; margin-bottom:2px; }
.story-links { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.story-links a { text-decoration:none; font-size:13px; font-weight:600; border:1px solid var(--line); border-radius:8px; padding:5px 12px; }
.story-links a:hover { background:var(--accent-soft); border-color:var(--accent); }
/* phase pipeline */
.phases { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:22px; }
.phase { position:relative; border:1px solid var(--line); border-radius:12px; padding:14px; display:grid; gap:10px; align-content:start; background:var(--bg); }
.phase.done { background:var(--accent-soft); border-color:color-mix(in srgb, var(--accent) 35%, transparent); }
.phase:not(:last-child)::after { content:"›"; position:absolute; right:-17px; top:50%; transform:translateY(-50%); color:var(--accent); font-size:24px; font-weight:700; line-height:1; }
.phase-head { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }
.phase-name { font-weight:700; display:flex; align-items:center; gap:8px; }
.step { width:24px; height:24px; border-radius:50%; background:var(--accent); color:#fff; display:grid; place-items:center; font-size:12px; font-weight:700; flex:none; }
.phase-metric b { font-size:20px; font-variant-numeric:tabular-nums; }
.phase-foot { display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; color:var(--muted); font-size:12px; font-variant-numeric:tabular-nums; border-top:1px dashed var(--line); padding-top:8px; }
/* status + result chips */
.pill, .res, .chip { display:inline-flex; align-items:center; gap:4px; font-size:11.5px; font-weight:700; white-space:nowrap; border-radius:999px; padding:2px 9px; }
.pill.good, .res.good { background:color-mix(in srgb, var(--good) 15%, transparent); color:var(--good); }
.pill.warning, .res.warning, .chip.warning { background:color-mix(in srgb, var(--warning) 18%, transparent); color:#a8620b; }
.res.critical, .chip.critical { background:color-mix(in srgb, var(--critical) 14%, transparent); color:var(--critical); }
.chip.info { background:color-mix(in srgb, var(--info) 14%, transparent); color:var(--info); }
.pill.muted, .res.muted, .chip.muted { background:var(--track); color:var(--muted); }
/* charts */
.grid3 { display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px; }
.panel { border:1px solid var(--line); border-radius:12px; padding:14px 16px; min-width:0; background:var(--surface); }
.bar-row { display:grid; grid-template-columns:120px 1fr 64px; gap:10px; align-items:center; padding:5px 0; }
.bar-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .bar-value { text-align:right; color:var(--muted); font-weight:600; font-variant-numeric:tabular-nums; }
.bar-track { display:flex; gap:2px; height:12px; background:var(--track); border-radius:999px; overflow:hidden; } .seg { height:100%; }
.seg.good { background:var(--good); } .seg.critical { background:var(--critical); } .seg.muted { background:var(--muted-fill); } .seg.accent { background:var(--info); }
.seg.c-in, .legend .c-in { background:color-mix(in srgb, var(--info) 45%, transparent); } .seg.c-cw, .legend .c-cw { background:var(--warning); }
.seg.c-cr, .legend .c-cr { background:var(--muted-fill); } .seg.c-out, .legend .c-out { background:var(--info); }
/* tables */
.table-wrap { overflow-x:auto; } table { width:100%; border-collapse:collapse; }
th, td { text-align:left; vertical-align:top; padding:9px 10px; border-bottom:1px solid var(--line); }
th { color:var(--muted); font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; background:var(--bg); }
tbody tr:hover { background:var(--bg); }
summary { cursor:pointer; font-weight:700; } details[open] summary { margin-bottom:10px; }
.story-box { display:block; } .story-box > summary { list-style:none; } .story-box > summary::-webkit-details-marker { display:none; }
.story-box > summary .story-title::before { content:'▸'; font-size:18px; color:var(--muted); transition:transform .15s; }
.story-box[open] > summary .story-title::before { transform:rotate(90deg); }
.story-box[open] > summary { margin-bottom:16px; } .story-body { display:grid; gap:16px; }
.story-toggle { display:flex; gap:8px; justify-content:flex-end; } .story-toggle button { font:inherit; font-size:13px; font-weight:600; cursor:pointer;
  border:1px solid var(--line); border-radius:8px; padding:5px 12px; background:var(--surface); color:var(--accent); }
.test-steps { border-top:1px solid var(--line); padding:8px 0; } .test-steps > summary { font-weight:600; } .test-steps[open] > summary { margin-bottom:6px; }
ol.steps { list-style:none; margin:0; padding-left:18px; font-size:13px; } ol.steps li { margin:3px 0; }
.step-mark { display:inline-block; width:14px; font-weight:700; } li.ok > .step-mark { color:var(--good); } li.bad > .step-mark { color:var(--critical); }
.step-err { color:var(--critical); font-family:ui-monospace,monospace; font-size:12px; white-space:pre-wrap; margin:4px 0 4px 16px; }
footer { color:var(--muted); font-size:12px; text-align:center; }
@media (max-width:900px) { .phases { grid-template-columns:repeat(2, minmax(0, 1fr)); gap:12px; } .phase::after { display:none; } }
@media (max-width:520px) { .phases { grid-template-columns:1fr; } .bar-row { grid-template-columns:90px 1fr 52px; } .hero { padding:20px; } h1 { font-size:26px; } }
`;
const head = (title) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>${CSS}</style></head>`;

const html = `${head('EventHub QA Dashboard')}
<body><main>
<header class="hero">
  <div class="hero-text">
    <div class="eyebrow">Capstone 4 · Multi-agent QA orchestrator</div>
    <h1>EventHub QA Dashboard</h1>
    <div class="hero-sub">Requirements → test cases → automated runs → healing, per Jira story</div>
    ${stories.length > 1 || evalData.faults ? `<nav class="index" aria-label="Stories">${stories.map((s) => `<a href="#${esc(s.key)}">${esc(s.key)}</a>`).join('')}${evalData.faults ? '<a href="#eval">Eval &amp; guardrails</a>' : ''}</nav>` : ''}
    <div class="hero-updated">Updated ${esc(generated)}</div>
  </div>
  <div class="hero-ring">${ring(totals.passRate, 'lg')}<div class="hero-ring-label">${totals.passed} of ${totals.passed + totals.failed} tests passing<br>in the latest runs</div></div>
</header>
<section class="tiles" aria-label="All stories">
  ${tile('Stories', totals.stories, 'Jira stories end to end', '', '◎')}
  ${tile('Test cases', totals.testCases, `${totals.automated} automated`, '', '☰')}
  ${tile('Passed', totals.passed, 'latest runs', 'good', '✓')}
  ${tile('Failed', totals.failed, 'see failures per story', 'critical', '✕')}
  ${tile('Healed / reported', `${totals.healed} / ${totals.reported}`, 'reported = app or sandbox issue', 'warning', '✚')}
  ${tile('Claude tokens', fmt(totals.tokens), `${fmt(totals.output)} output`, 'info', '◆')}
  ${tile('Claude cost', usd(totals.cost.total), `input ${usd(totals.cost.input)} · cache write ${usd(totals.cost.cacheWrite)} · cache read ${usd(totals.cost.cacheRead)} · output ${usd(totals.cost.output)}`, 'info', '$')}
  ${tile('Phase time', `${totals.minutes} min`, 'all phases, all stories', '', '◷')}
</section>
<div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--critical)"></i>Failed</span><span><i style="background:var(--muted-fill)"></i>Not run</span><span><i class="c-in"></i>Input $</span><span><i class="c-cw"></i>Cache write $</span><span><i class="c-cr"></i>Cache read $</span><span><i class="c-out"></i>Output $</span></div>
<p class="muted small">Cost = tokens × Anthropic API list price per model (qa.config.json "pricesUsdPerMTok"). On a Claude subscription this is the API-equivalent cost, not the bill.</p>
${stories.length ? `<div class="story-toggle"><button type="button" onclick="document.querySelectorAll('details.story-box').forEach((d) => { d.open = true; })">Expand all</button><button type="button" onclick="document.querySelectorAll('details.story-box').forEach((d) => { d.open = false; })">Collapse all</button></div>
<script>function openHash() { const d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') d.open = true; }
addEventListener('hashchange', openHash); addEventListener('DOMContentLoaded', openHash);</script>` : ''}
${stories.map(storySection).join('\n') || '<p>No stories in qa-runs/ yet. Run /analyze-story to start one.</p>'}
${evalSection(evalData, false)}
<footer>Built by tools/dashboard.mjs from qa-runs/ (run.json, 01–04 files, results.json, history.md). Tokens are counted from Claude Code's local logs per phase.</footer>
</main></body></html>
`;
await writeFile(path.join(ROOT, 'dashboard.html'), html);
if (evalData.faults) {
  await writeFile(EVAL_PAGE, `${head('Self-healing eval: fault details')}
<body><main>
<div class="header"><div><h1>Self-healing eval</h1><div class="muted"><a href="${path.relative(path.dirname(EVAL_PAGE), path.join(ROOT, 'dashboard.html'))}">← QA dashboard</a></div></div>
  <div class="muted small">Updated ${esc(generated)}</div></div>
${evalSection(evalData, true)}
<footer>Built by tools/dashboard.mjs from eval/faults/faults.json, eval/faults/results.json and each run's guardrails.jsonl.</footer>
</main></body></html>
`);
}
console.log(`Wrote ${ROOT}/dashboard.html and ${ROOT}/dashboard-data.json: ${totals.stories} stories, ${totals.testCases} test cases, ${totals.passed} passed, ${totals.failed} failed.`);

// Opt-in: `npm run dashboard -- --open` also opens the page in the default browser. Without --open nothing changes
// (the phases call this script too, and must not open windows).
if (process.argv.includes('--open') || process.env.npm_config_open === 'true') {
  const { spawn } = await import('node:child_process');
  const file = path.resolve(ROOT, 'dashboard.html');
  const [cmd, args] = process.platform === 'darwin' ? ['open', [file]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', file]] : ['xdg-open', [file]];
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log(`Could not open a browser; open this file yourself: ${file}`));
  child.unref();
}
