#!/usr/bin/env node
// PreToolUse hook (all tools): stops the running phase once it has used more tokens or minutes than qa.config.json allows.
// Tokens = every Claude call since the phase started (same window as tools/token-usage.mjs), budgeted as effective tokens:
// input + cacheWrite + output + cacheReadWeight * cacheRead (cache reads are cheap and repeat the whole context every call).
// Exit 2 = block (reason on stderr, shown to Claude); exit 0 = allow. Blocks are logged like guard-files.mjs blocks.
// Runs on every tool call, so the token count is cached in a temp file for 30 seconds.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { currentRun, loadConfig, logBlock } from './guard-common.mjs';
import { loadCalls, sumBetween } from './token-usage.mjs';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
process.chdir(root); // run folders and Claude Code's log folder are found from the project root

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); } // unreadable input: allow
const tool = input.tool_name || '';
const command = input.tool_input?.command || '';

// Closing a phase is always allowed, or a stopped phase could never be closed. Only the bare command, nothing chained.
const CLOSE = /^\s*node\s+(?:\S*\/)?tools\/qa-run\.mjs\s+phase\s+[a-z]+\s+[\w.-]+\s+end\s*$/;
if (tool === 'Bash' && CLOSE.test(command)) process.exit(0);

const run = await currentRun();
if (run.phase === 'none') process.exit(0);
const config = loadConfig();
const limit = config.phases?.[run.phase];
if (!limit) process.exit(0);

const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));
async function stop(rule, reason) {
  await logBlock(run, { tool, file: '', rule, reason });
  process.stderr.write(`${reason}. Close the phase with: node tools/qa-run.mjs phase ${run.phase} ${run.key} end`
    + ` and tell the human (they can raise the limit in qa.config.json).\n`);
  process.exit(2);
}

const minutes = (Date.now() - Date.parse(run.start)) / 60000;
if (limit.maxMinutes && minutes > limit.maxMinutes)
  await stop('budget-time', `BUDGET STOP: ${run.phase} ran ${Math.floor(minutes)} of ${limit.maxMinutes} minutes`);

if (limit.maxTokens) {
  const cacheFile = path.join(os.tmpdir(), `qa-budget-${createHash('sha1').update(root).digest('hex').slice(0, 8)}.json`);
  let cache = {};
  try { cache = JSON.parse(readFileSync(cacheFile, 'utf8')); } catch { /* no cache yet */ }
  let t = cache.tokens;
  if (!(t && cache.dir === run.dir && cache.phase === run.phase && cache.start === run.start && Date.now() - cache.at < 30000)) {
    t = sumBetween(await loadCalls(), run.start);
    try { writeFileSync(cacheFile, JSON.stringify({ at: Date.now(), dir: run.dir, phase: run.phase, start: run.start, tokens: t })); } catch { /* cache is optional */ }
  }
  const weight = config.cacheReadWeight ?? 0.1;
  const effective = t.input + t.cacheWrite + t.output + weight * t.cacheRead;
  if (effective > limit.maxTokens)
    await stop('budget-tokens', `BUDGET STOP: ${run.phase} used ${short(effective)} of ${short(limit.maxTokens)} effective tokens`
      + ` (raw ${short(t.total)}, cache reads counted at ${weight})`);
}
process.exit(0);
