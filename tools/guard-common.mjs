// Shared by the guard hooks (guard-files.mjs, guard-budget.mjs): limits, which phase is running, and where blocks are logged.
// Paths are relative to the project root (the hooks chdir there first).
import { readdir, appendFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readJson, runFolder } from './qa-data.mjs';

/** qa.config.json (phase limits, maxHealAttempts, healingStaleHours). Missing or broken file = no limits. */
export function loadConfig() {
  try { return JSON.parse(readFileSync('qa.config.json', 'utf8')); } catch { return {}; }
}

/** The running phase: { key, dir, phase, start, eval } or { dir: '', phase: 'none' }. eval = fault id of an eval run, else ''.
 *  Looks at the latest analysis and execution run of every story; a phase is running if it has a start but no end.
 *  Runs marked "test": true are skipped unless GUARD_TEST=1. A healing phase older than healingStaleHours is
 *  treated as left open by mistake and ignored. If several phases are open, healing wins, else the newest start. */
export async function currentRun() {
  const staleMs = (loadConfig().healingStaleHours ?? 2) * 3600e3;
  const includeTest = process.env.GUARD_TEST === '1';
  const keys = (await readdir('qa-runs', { withFileTypes: true }).catch(() => []))
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && d.name !== 'share').map((d) => d.name);
  const open = [];
  for (const key of keys) {
    for (const kind of ['analysis', 'execution']) {
      const dir = await runFolder(key, kind);
      if (!dir) continue;
      const run = await readJson(path.join(dir, 'run.json'), {});
      if (run?.test && !includeTest) continue;
      for (const [phase, span] of Object.entries(run?.phases || {})) {
        if (!span.start || span.end) continue;
        if (phase === 'healing' && Date.now() - Date.parse(span.start) >= staleMs) {
          process.stderr.write(`guard: ignoring healing phase open since ${span.start} in ${dir} (older than ${staleMs / 3600e3}h; close it with: node tools/qa-run.mjs phase healing ${key} end)\n`);
          continue;
        }
        open.push({ key, dir, phase, start: span.start, eval: run.eval || '' });
      }
    }
  }
  return open.find((r) => r.phase === 'healing') || open.sort((a, b) => a.start.localeCompare(b.start)).at(-1)
    || { dir: '', phase: 'none' };
}

/** Appends one block to the running phase's guardrails.jsonl, or to qa-runs/_guardrails.jsonl when no phase is running. */
export async function logBlock(run, entry) {
  const file = run.dir ? path.join(run.dir, 'guardrails.jsonl') : path.join('qa-runs', '_guardrails.jsonl');
  await appendFile(file, JSON.stringify({ time: new Date().toISOString(), phase: run.phase, ...entry }) + '\n').catch(() => {});
}
