#!/usr/bin/env node
// Writes summary.html into an execution run folder: one self-contained page (no internet needed) with
// Jira story -> requirements -> test cases -> automation -> result, failures with screenshots, and the trend over runs.
// Usage: node tools/run-summary.mjs <KEY> [execution timestamp]      (runs automatically from qa-run.mjs finish)
import { writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import {
  exists, readText, readJson, parseTestCases, parseRequirements, findAutomatedTests, parseResults, tableColumn, runFolder,
} from './qa-data.mjs';
import { PHASES, fmt, usd } from './token-usage.mjs';

const [key, stamp] = process.argv.slice(2);
if (!key) { console.error('Usage: node tools/run-summary.mjs <KEY> [execution timestamp]'); process.exit(1); }
const execDir = await runFolder(key, 'execution', stamp);
if (!execDir || !(await exists(execDir))) { console.error(`No execution run for ${key}`); process.exit(1); }
const run = await readJson(path.join(execDir, 'run.json'), {});
const analysisDir = await runFolder(key, 'analysis', run.analysis);

// ---------- gather ----------
const cases = parseTestCases(await readText(path.join(analysisDir, '02-test-cases.md')));
const { scope, reqs } = parseRequirements(await readText(path.join(analysisDir, '01-requirements.md')));
const jiraMd = await readText(path.join(analysisDir, 'sources', `${key}.md`));
const site = (jiraMd.match(/^- Site:\s*(\S+)/m) || [])[1];
const jiraUrl = site ? `https://${site}/browse/${key}` : '';
const automated = await findAutomatedTests(key);
const results03 = await readText(path.join(execDir, '03-run-results.md'));
const heal04 = await readText(path.join(execDir, '04-heal-report.md'));
const likelyCause = tableColumn(results03, 'Likely cause');
const healResult = tableColumn(heal04, 'Result');
const healCause = tableColumn(heal04, 'Cause');

let results = parseResults(await readJson(path.join(execDir, 'results.json')));
if (!results.size) {
  // Older runs without results.json: take pass/fail from the 03 table.
  for (const [id, r] of tableColumn(results03, 'Result')) {
    results.set(id, { status: /pass/i.test(r) ? 'passed' : /fail/i.test(r) ? 'failed' : 'skipped', duration: 0, error: '', screenshot: '' });
  }
  for (const [id, e] of tableColumn(results03, 'Error (first line)')) if (results.has(id)) results.get(id).error = e.replace(/`/g, '');
}

// Screenshots: Playwright saves them under test-results/; qa-run finish copied that to <run>/traces/.
const traceDirs = await readdir(path.join(execDir, 'traces')).catch(() => []);
async function screenshotFor(id, shot) {
  if (shot) {
    const rel = shot.split(/test-results[\\/]/)[1];
    if (rel && (await exists(path.join(execDir, 'traces', rel)))) return `traces/${rel}`;
  }
  for (const d of traceDirs.filter((n) => n.includes(id))) {
    const png = (await readdir(path.join(execDir, 'traces', d)).catch(() => [])).find((f) => f.endsWith('.png'));
    if (png) return `traces/${d}/${png}`;
  }
  return '';
}

const rows = [];
for (const tc of cases) {
  const r = results.get(tc.id);
  const auto = automated.get(tc.id);
  rows.push({
    ...tc,
    module: auto?.module || '', scenario: auto?.scenario || '', file: auto?.file || '',
    status: r?.status || (auto ? 'not run' : 'manual'), duration: r?.duration || 0, error: r?.error || '',
    screenshot: r && r.status !== 'passed' ? await screenshotFor(tc.id, r.screenshot) : '',
  });
}
const count = (pred) => rows.filter(pred).length;
const total = rows.length;
const passed = count((r) => r.status === 'passed');
const failed = count((r) => r.status === 'failed');
const flaky = count((r) => r.status === 'flaky');
const executed = passed + failed + flaky;
const passRate = executed ? Math.round((passed / executed) * 100) : 0;
const autoCount = count((r) => r.file);
const covered = reqs.filter((q) => rows.some((r) => r.covers.split(',').map((s) => s.trim()).includes(q.id)));
const durationMs = run.started && run.finished ? new Date(run.finished) - new Date(run.started) : rows.reduce((s, r) => s + r.duration, 0);

// Trend from history.md (execution lines only).
const history = (await readText(path.join('qa-runs', key, 'history.md'))).split('\n')
  .map((l) => l.match(/^\|\s*([\d_-]+)\s*\|\s*execution\s*\|[^|]*\|\s*(\d+) passed, (\d+) failed/))
  .filter(Boolean).map((m) => ({ run: m[1], passed: +m[2], failed: +m[3] }));

// ---------- html helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STATUS = {
  passed: ['✓', 'Passed', 'good'], failed: ['✕', 'Failed', 'critical'], flaky: ['!', 'Flaky', 'warning'],
  skipped: ['–', 'Skipped', 'muted'], 'not run': ['–', 'Not run', 'muted'], manual: ['–', 'Manual', 'muted'],
};
const badge = (s) => { const [icon, label, tone] = STATUS[s] || STATUS.skipped; return `<span class="badge ${tone}"><span aria-hidden="true">${icon}</span> ${label}</span>`; };
const secs = (ms) => (ms >= 60000 ? `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` : `${(ms / 1000).toFixed(1)}s`);
const fmtRun = (ts) => ts.replace(/_(\d\d)-(\d\d)-(\d\d)(-\d+)?$/, ' $1:$2:$3$4');

function stackedBar(label, p, f, max, title) {
  const w = (n) => (max ? (n / max) * 100 : 0);
  return `<div class="bar-row" title="${esc(title)}">
    <div class="bar-label">${esc(label)}</div>
    <div class="bar-track">${p ? `<div class="seg good" style="width:${w(p)}%"></div>` : ''}${f ? `<div class="seg critical" style="width:${w(f)}%"></div>` : ''}</div>
    <div class="bar-value">${p} / ${p + f}</div></div>`;
}
const groupBars = (field) => {
  const groups = [...new Set(rows.map((r) => r[field]).filter(Boolean))];
  const max = Math.max(1, ...groups.map((g) => count((r) => r[field] === g)));
  return groups.map((g) => {
    const p = count((r) => r[field] === g && r.status === 'passed');
    const f = count((r) => r[field] === g && (r.status === 'failed' || r.status === 'flaky'));
    return stackedBar(g, p, f, max, `${g}: ${p} passed, ${f} failed`);
  }).join('');
};
const trendMax = Math.max(1, ...history.map((h) => h.passed + h.failed));
const trend = history.length > 1
  ? history.map((h) => stackedBar(fmtRun(h.run), h.passed, h.failed, trendMax, `${fmtRun(h.run)}: ${h.passed} passed, ${h.failed} failed`)).join('')
  : '<p class="muted">The trend appears after the second test run of this story.</p>';

const trace = reqs.map((q) => {
  const tcs = rows.filter((r) => r.covers.split(',').map((s) => s.trim()).includes(q.id));
  if (!tcs.length) return `<tr><td class="nowrap">${esc(q.id)}</td><td>${esc(q.text)}</td><td colspan="4" class="muted">No test case</td></tr>`;
  return tcs.map((r, i) => `<tr>${i === 0 ? `<td rowspan="${tcs.length}" class="nowrap">${esc(q.id)}</td><td rowspan="${tcs.length}">${esc(q.text)}</td>` : ''}
    <td class="nowrap">${esc(r.id)}</td><td>${esc(r.title)}</td>
    <td>${r.file ? `${esc(r.module)} · ${esc(r.scenario)}<br><span class="muted small">${esc(r.file)}</span>` : '<span class="muted">Manual</span>'}</td>
    <td class="nowrap">${badge(r.status)}${r.duration ? `<br><span class="muted small">${secs(r.duration)}</span>` : ''}</td></tr>`).join('');
}).join('');

const failures = rows.filter((r) => r.status === 'failed' || r.status === 'flaky').map((r) => `
  <article class="failure">
    <h3>${badge(r.status)} ${esc(r.id)} ${esc(r.title)}</h3>
    <dl>
      <dt>Where</dt><dd>${esc(r.file)} (${esc(r.module)} · ${esc(r.scenario)})</dd>
      <dt>Error</dt><dd><code>${esc(r.error || 'see the Playwright report')}</code></dd>
      <dt>Likely cause</dt><dd>${esc(likelyCause.get(r.id) || 'not classified yet (03-run-results.md)')}</dd>
      <dt>Healing</dt><dd>${healResult.has(r.id) ? `${esc(healResult.get(r.id))} (cause: ${esc(healCause.get(r.id) || '')})` : 'not healed yet'}</dd>
    </dl>
    ${r.screenshot ? `<a href="${esc(r.screenshot)}"><img src="${esc(r.screenshot)}" alt="Screenshot when ${esc(r.id)} failed" loading="lazy"></a>` : ''}
  </article>`).join('') || '<p>No failures in this run.</p>';

// Token usage per phase (from run.json "tokens", written by tools/token-usage.mjs).
const analysisRunJson = await readJson(path.join(analysisDir, 'run.json'), {});
const phaseTokens = { ...(analysisRunJson.tokens || {}), ...(run.tokens || {}) };
const tokenRows = Object.keys(PHASES).filter((p) => phaseTokens[p]).map((p) => ({ phase: PHASES[p].label, ...phaseTokens[p] }));
const tokenSum = tokenRows.reduce((a, r) => { for (const f of ['calls', 'input', 'cacheWrite', 'cacheRead', 'output', 'total']) a[f] = (a[f] || 0) + r[f]; a.cost += r.cost?.total || 0; return a; }, { cost: 0 });
const costCell = (c) => (c ? `<span title="input ${usd(c.input)} · cache write ${usd(c.cacheWrite)} · cache read ${usd(c.cacheRead)} · output ${usd(c.output)}">${usd(c.total)}</span>` : '–');
const tokenMax = Math.max(1, ...tokenRows.map((r) => r.output));
const tokenTable = tokenRows.length ? `
  <div class="table-wrap"><table>
    <thead><tr><th>Phase</th><th class="num">Claude calls</th><th class="num">New input</th><th class="num">Cache read</th><th class="num">Output</th><th class="num">Total</th><th class="num">Cost</th><th>Output by model</th></tr></thead>
    <tbody>${tokenRows.map((r) => `<tr><td>${esc(r.phase)}</td><td class="num">${r.calls}</td><td class="num">${fmt(r.input + r.cacheWrite)}</td>
      <td class="num">${fmt(r.cacheRead)}</td><td class="num"><span class="tbar" style="width:${Math.max(2, (r.output / tokenMax) * 60)}px" title="${r.output.toLocaleString()} output tokens"></span>${fmt(r.output)}</td>
      <td class="num">${fmt(r.total)}</td><td class="num">${costCell(r.cost)}</td><td class="small muted">${Object.entries(r.models || {}).map(([m, o]) => `${esc(m)}: ${fmt(o)}`).join('<br>')}</td></tr>`).join('')}
      <tr class="sum"><td>All phases</td><td class="num">${tokenSum.calls}</td><td class="num">${fmt(tokenSum.input + tokenSum.cacheWrite)}</td><td class="num">${fmt(tokenSum.cacheRead)}</td><td class="num">${fmt(tokenSum.output)}</td><td class="num">${fmt(tokenSum.total)}</td><td class="num">${usd(tokenSum.cost)}</td><td></td></tr>
    </tbody></table></div>
  <p class="small muted">Counted from Claude Code's local logs: every Claude call (main conversation and Playwright agents) between each phase's start and end.
  New input = fresh input + cache writes. Cache reads are re-read conversation context and are billed far below normal input.
  Cost = tokens × Anthropic API list price (qa.config.json "pricesUsdPerMTok"); hover a cost for its split. On a Claude subscription this is the API-equivalent cost, not the bill.</p>`
  : '<p class="muted">No phase times recorded for this run, so no token usage yet.</p>';

const link = async (file, label) => ((await exists(path.join(execDir, file))) ? `<a href="${file}">${label}</a>` : `<span class="muted">${label} (not in this run)</span>`);
const links = [
  await link('report/index.html', 'Full Playwright report'), await link('03-run-results.md', '03 Run results'),
  await link('04-heal-report.md', '04 Heal report'), await link('junit.xml', 'JUnit XML'), await link('results.json', 'results.json'),
].join(' · ');

const tile = (label, value, tone = '', note = '') =>
  `<div class="tile ${tone}"><div class="tile-label">${label}</div><div class="tile-value">${value}</div>${note ? `<div class="tile-note">${note}</div>` : ''}</div>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Run summary ${esc(key)}</title>
<style>
:root { --bg:#f6f7f9; --surface:#ffffff; --text:#191919; --muted:#666666; --line:#e3e5e8;
  --good:#0aac23; --critical:#dc3c3d; --warning:#fbb315; --accent:#257de0; }
@media (prefers-color-scheme: dark) { :root { --bg:#111214; --surface:#191919; --text:#efefef; --muted:#9c9c9c; --line:#2c2e31; --accent:#338ced; } }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--text); font:14px/1.5 system-ui, -apple-system, "Segoe UI", Arial, sans-serif; }
main { max-width:1100px; margin:0 auto; padding:24px 16px 48px; }
h1 { font-size:22px; margin:0 0 4px; } h2 { font-size:16px; margin:28px 0 10px; } h3 { font-size:14px; margin:0 0 8px; }
a { color:var(--accent); } .muted { color:var(--muted); } .small { font-size:12px; } .nowrap { white-space:nowrap; }
.meta { display:flex; flex-wrap:wrap; gap:4px 18px; color:var(--muted); margin:6px 0 0; }
.card { background:var(--surface); border:1px solid var(--line); border-radius:10px; padding:16px; }
.tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:12px; margin-top:20px; }
.tile { background:var(--surface); border:1px solid var(--line); border-radius:10px; padding:12px 14px; border-top:3px solid var(--line); }
.tile.good { border-top-color:var(--good); } .tile.critical { border-top-color:var(--critical); }
.tile-label { color:var(--muted); font-size:12px; } .tile-value { font-size:26px; font-weight:650; } .tile-note { color:var(--muted); font-size:12px; }
.grid2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:12px; }
.bar-row { display:grid; grid-template-columns:150px 1fr 56px; align-items:center; gap:10px; padding:5px 0; }
.bar-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .bar-value { text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
.bar-track { display:flex; gap:2px; height:14px; }
.seg { height:100%; } .seg:last-child { border-radius:0 4px 4px 0; } .seg.good { background:var(--good); } .seg.critical { background:var(--critical); }
.bar-row:hover .bar-track { opacity:.85; }
.legend { display:flex; gap:16px; color:var(--muted); font-size:12px; margin-bottom:6px; }
.legend i { display:inline-block; width:10px; height:10px; border-radius:2px; margin-right:6px; vertical-align:-1px; }
table { width:100%; border-collapse:collapse; background:var(--surface); }
th, td { text-align:left; vertical-align:top; padding:8px 10px; border-bottom:1px solid var(--line); }
th { font-size:12px; color:var(--muted); font-weight:600; background:var(--surface); position:sticky; top:0; }
.table-wrap { overflow-x:auto; border:1px solid var(--line); border-radius:10px; }
.badge { display:inline-flex; gap:4px; align-items:center; font-weight:600; font-size:12px; }
.badge.good span { color:var(--good); } .badge.critical span { color:var(--critical); } .badge.warning span { color:var(--warning); } .badge.muted { color:var(--muted); }
.failure { background:var(--surface); border:1px solid var(--line); border-left:3px solid var(--critical); border-radius:10px; padding:14px 16px; margin-bottom:12px; }
.failure dl { display:grid; grid-template-columns:110px 1fr; gap:4px 12px; margin:0 0 10px; } .failure dt { color:var(--muted); } .failure dd { margin:0; }
.failure code { white-space:pre-wrap; word-break:break-word; font-size:12px; }
.failure img { display:block; max-width:min(100%, 560px); max-height:360px; object-fit:contain; object-position:left top; border:1px solid var(--line); border-radius:6px; }
.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
.tbar { display:inline-block; height:8px; background:var(--accent); border-radius:0 4px 4px 0; margin-right:8px; vertical-align:0; }
tr.sum td { font-weight:650; }
.auto-warn { background:#fff4d6; color:#191919; border-left:4px solid var(--warning); padding:8px 12px; margin:12px 0; border-radius:4px; }
footer { margin-top:28px; color:var(--muted); font-size:12px; }
@media (max-width:600px) { .bar-row { grid-template-columns:100px 1fr 48px; } .failure dl { grid-template-columns:1fr; } }
</style></head>
<body><main>
<h1>Run summary: ${esc(key)}</h1>
${run.orchestrator?.mode === 'auto' || analysisRunJson.orchestrator?.mode === 'auto' ? '<p class="auto-warn" role="note">⚠ <strong>Auto run:</strong> produced end to end without human approval. Please check the outputs.</p>' : ''}
<div>${esc(scope || key)} ${jiraUrl ? `· <a href="${esc(jiraUrl)}">Open in Jira</a>` : ''}</div>
<div class="meta">
  <span>Run ${esc(fmtRun(path.basename(execDir)))}</span>
  ${run.by ? `<span>By ${esc(run.by)}</span>` : ''}
  ${run.baseUrl ? `<span>App ${esc(run.baseUrl)}</span>` : ''}
  <span>${esc(run.browser || 'chromium')}${run.playwright ? ` · Playwright ${esc(run.playwright.replace(/^Version /, ''))}` : ''}</span>
  ${durationMs ? `<span>Duration ${secs(durationMs)}</span>` : ''}
  <span>Test cases from analysis ${esc(fmtRun(path.basename(analysisDir)))}</span>
</div>

<section class="tiles" aria-label="Results">
  ${tile('Test cases', total)}
  ${tile('<span aria-hidden="true" style="color:var(--good)">✓</span> Passed', passed, 'good')}
  ${tile('<span aria-hidden="true" style="color:var(--critical)">✕</span> Failed', failed + flaky, failed + flaky ? 'critical' : '', flaky ? `${flaky} flaky` : '')}
  ${tile('Pass rate', `${passRate}%`, '', `of ${executed} run`)}
  ${tile('Requirements covered', `${covered.length}/${reqs.length}`)}
  ${tile('Automated', `${autoCount}/${total}`)}
  ${tokenRows.length ? tile('Tokens (all phases)', fmt(tokenSum.total), '', `${fmt(tokenSum.output)} output`) : ''}
</section>

<div class="grid2" style="margin-top:12px">
  <section class="card"><h2 style="margin-top:0">By module</h2>
    <div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--critical)"></i>Failed</span></div>
    ${groupBars('module') || '<p class="muted">No automated tests.</p>'}</section>
  <section class="card"><h2 style="margin-top:0">Valid / invalid scenarios</h2>
    <div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--critical)"></i>Failed</span></div>
    ${groupBars('scenario') || '<p class="muted">No automated tests.</p>'}</section>
</div>

<h2>Failures</h2>
${failures}

<h2>Traceability: requirement → test case → result</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Requirement</th><th>What it says</th><th>Test case</th><th>Title</th><th>Automated in</th><th>Result</th></tr></thead>
  <tbody>${trace}</tbody>
</table></div>

<h2>Token usage (Claude)</h2>
${tokenTable}

<h2>Trend (all test runs of ${esc(key)})</h2>
<section class="card">
  <div class="legend"><span><i style="background:var(--good)"></i>Passed</span><span><i style="background:var(--critical)"></i>Failed</span></div>
  ${trend}
</section>

<footer>${links}<br>Generated ${esc(new Date().toLocaleString('sv-SE').slice(0, 16))} by tools/run-summary.mjs from ${esc(execDir)}.</footer>
</main></body></html>
`;
await writeFile(path.join(execDir, 'summary.html'), html);
console.log(`Wrote ${path.join(execDir, 'summary.html')}: ${passed} passed, ${failed + flaky} failed, ${covered.length}/${reqs.length} requirements covered.`);
