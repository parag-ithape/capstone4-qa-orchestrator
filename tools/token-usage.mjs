#!/usr/bin/env node
// Token usage per QA phase, read from Claude Code's local session logs (~/.claude/projects/<this project>/*.jsonl).
// Only the token counts are read, never the conversation text.
// A phase's tokens = every Claude call (main conversation + Playwright agents) between the phase's start and end,
// as recorded in run.json "phases" by tools/qa-run.mjs.
//
// Usage: node tools/token-usage.mjs <KEY>          (npm run usage -- SCRUM-6)
//        prints a table and writes "tokens" into the latest analysis and execution run.json
import { readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readJson, runFolder } from './qa-data.mjs';
import { loadConfig } from './guard-common.mjs';

export const PHASES = {
  requirements: { label: '1 Requirements', kind: 'analysis' },
  testcases: { label: '2 Test cases', kind: 'analysis' },
  automation: { label: '3 Automate + run', kind: 'execution' },
  healing: { label: '4 Heal', kind: 'execution' },
};

function logsDir() {
  const base = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  return path.join(base, 'projects', process.cwd().replace(/[^A-Za-z0-9]/g, '-'));
}

/** Every Claude call in this project's logs: { time, model, agent, input, cacheWrite, cacheRead, output }. */
export async function loadCalls() {
  const dir = logsDir();
  const files = [];
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.name.endsWith('.jsonl')) files.push(p);
    }
  };
  await walk(dir);
  const calls = new Map(); // message id -> call (streamed replies repeat the same id)
  for (const f of files) {
    const agent = f.includes(`${path.sep}subagents${path.sep}`);
    for (const line of (await readFile(f, 'utf8')).split('\n')) {
      if (!line.includes('"usage"')) continue;
      let e;
      try { e = JSON.parse(line); } catch { continue; }
      const m = e.message;
      if (e.type !== 'assistant' || !m?.usage) continue;
      const u = m.usage;
      calls.set(m.id || e.uuid, {
        time: e.timestamp, model: m.model || '', agent,
        input: u.input_tokens || 0, cacheWrite: u.cache_creation_input_tokens || 0,
        cacheRead: u.cache_read_input_tokens || 0, output: u.output_tokens || 0,
        cacheWrite1h: u.cache_creation?.ephemeral_1h_input_tokens || 0,
      });
    }
  }
  return [...calls.values()];
}

// ---------- cost in $ (prices per 1M tokens from qa.config.json "pricesUsdPerMTok") ----------
const PRICES = loadConfig().pricesUsdPerMTok || {};
const priceFor = (model) => PRICES[Object.keys(PRICES).find((k) => !k.startsWith('_') && model.includes(k))] || null;
/** Cost of one call in $, split by token kind. Unknown model -> null (shown as "no price"). */
export function callCost(c) {
  const p = priceFor(c.model);
  if (!p) return null;
  const w1h = c.cacheWrite1h || 0;
  const parts = {
    input: (c.input * p.input) / 1e6,
    cacheWrite: ((c.cacheWrite - w1h) * p.cacheWrite5m + w1h * p.cacheWrite1h) / 1e6,
    cacheRead: (c.cacheRead * p.cacheRead) / 1e6,
    output: (c.output * p.output) / 1e6,
  };
  return { ...parts, total: parts.input + parts.cacheWrite + parts.cacheRead + parts.output };
}
const emptyCost = () => ({ input: 0, cacheWrite: 0, cacheRead: 0, output: 0, total: 0 });
export const usd = (n) => (n == null ? '–' : n >= 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(3)}`);

const empty = () => ({ calls: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, total: 0, models: {}, cost: emptyCost(), costByModel: {}, unpriced: 0 });
/** Sum of calls between start and end (ISO times). */
export function sumBetween(calls, start, end) {
  const t = empty();
  if (!start) return t;
  const a = Date.parse(start);
  const b = end ? Date.parse(end) : Date.now();
  for (const c of calls) {
    const ts = Date.parse(c.time);
    if (ts < a || ts > b) continue;
    t.calls++; t.input += c.input; t.cacheWrite += c.cacheWrite; t.cacheRead += c.cacheRead; t.output += c.output;
    const name = `${c.model.replace(/^claude-/, '')}${c.agent ? ' (agent)' : ''}`;
    t.models[name] = (t.models[name] || 0) + c.output;
    const cost = callCost(c);
    if (!cost) { t.unpriced++; continue; }
    for (const f of Object.keys(t.cost)) t.cost[f] += cost[f];
    t.costByModel[name] = (t.costByModel[name] || 0) + cost.total;
  }
  t.total = t.input + t.cacheWrite + t.cacheRead + t.output;
  return t;
}

/** Writes "tokens" (per phase) into a run folder's run.json and returns it. */
export async function updateRun(dir, calls) {
  const runFile = path.join(dir, 'run.json');
  const run = await readJson(runFile, null);
  if (!run) return null;
  const tokens = {};
  for (const [phase, span] of Object.entries(run.phases || {})) tokens[phase] = sumBetween(calls, span.start, span.end);
  run.tokens = tokens;
  await writeFile(runFile, JSON.stringify(run, null, 2) + '\n');
  return tokens;
}

const k = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n));
export const fmt = k;

// ---------- CLI ----------
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.argv[2];
  if (!key) { console.error('Usage: node tools/token-usage.mjs <KEY>'); process.exit(1); }
  const calls = await loadCalls();
  if (!calls.length) { console.error(`No Claude Code logs found in ${logsDir()}`); process.exit(1); }
  const rows = [];
  for (const kind of ['analysis', 'execution']) {
    const dir = await runFolder(key, kind);
    if (!dir) continue;
    const tokens = (await updateRun(dir, calls)) || {};
    for (const [phase, t] of Object.entries(tokens)) rows.push({ phase: PHASES[phase]?.label || phase, run: path.basename(dir), ...t });
  }
  if (!rows.length) { console.log(`No phase times recorded yet for ${key}.`); process.exit(0); }
  const pad = (s, n) => String(s).padEnd(n);
  const lpad = (s, n) => String(s).padStart(n);
  console.log(`Token usage: ${key}  (from ${logsDir()})\n`);
  console.log(`${pad('Phase', 18)}${pad('Run', 22)}${lpad('Calls', 6)}${lpad('Input', 9)}${lpad('Cache write', 13)}${lpad('Cache read', 12)}${lpad('Output', 9)}${lpad('Total', 9)}${lpad('Cost', 10)}`);
  const sum = empty();
  for (const r of rows) {
    console.log(`${pad(r.phase, 18)}${pad(r.run, 22)}${lpad(r.calls, 6)}${lpad(k(r.input), 9)}${lpad(k(r.cacheWrite), 13)}${lpad(k(r.cacheRead), 12)}${lpad(k(r.output), 9)}${lpad(k(r.total), 9)}${lpad(usd(r.cost?.total), 10)}`);
    for (const f of ['calls', 'input', 'cacheWrite', 'cacheRead', 'output', 'total']) sum[f] += r[f];
    for (const f of Object.keys(sum.cost)) sum.cost[f] += r.cost?.[f] || 0;
  }
  console.log(`${pad('All phases', 40)}${lpad(sum.calls, 6)}${lpad(k(sum.input), 9)}${lpad(k(sum.cacheWrite), 13)}${lpad(k(sum.cacheRead), 12)}${lpad(k(sum.output), 9)}${lpad(k(sum.total), 9)}${lpad(usd(sum.cost.total), 10)}`);
  const c = sum.cost;
  console.log(`\nCost split: input ${usd(c.input)} · cache write ${usd(c.cacheWrite)} · cache read ${usd(c.cacheRead)} · output ${usd(c.output)}`);
  console.log('Cost = tokens x API list price (qa.config.json "pricesUsdPerMTok"). On a Claude subscription this is the API-equivalent cost, not your bill.');
  console.log('\nSaved in run.json ("tokens") of the latest analysis and execution runs.');
}
