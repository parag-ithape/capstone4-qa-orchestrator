#!/usr/bin/env node
// Reviewer check for phase 4, as code. For every <run>/heal/*.before copy, compares it with the matching .after snapshot
// (saved at the end of healing, so the check gives the same answer later) and fails if
//   - a line containing expect( changed (indentation ignored),
//   - config/messages.config.ts (support/messages.ts in older runs) changed at all,
//   - test.skip / test.fixme / test.only was added,
// and fails if any test in this run was healed more than maxHealAttempts times (qa.config.json), counted from memory/heal-memory.json.
// Prints PASS/FAIL per file with its diff. Exit 1 on any FAIL.
//
// Usage: node tools/check-heal-diff.mjs <KEY> [timestamp] [--save-after]
//   --save-after  first saves the current version of every .before file as heal/<same name>.after (end of healing).
// Without a .after (older runs, or during healing) the current file is used instead.
// Copies are named after their path with / replaced by _ (pages_EventsPage.ts.before). Older runs used just the file name;
// if that name matches several files (tests/ui/events.spec.ts and tests/api/events.spec.ts) the closest one is used.
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readJson, readText, runFolder, tableColumn, exists } from './qa-data.mjs';
import { loadConfig } from './guard-common.mjs';

const args = process.argv.slice(2);
const saveAfter = args.includes('--save-after');
const [key, stamp] = args.filter((a) => a !== '--save-after');
if (!key) { console.error('Usage: node tools/check-heal-diff.mjs <KEY> [timestamp] [--save-after]'); process.exit(1); }
const dir = await runFolder(key, 'execution', stamp);
if (!dir || !(await exists(dir))) { console.error(`No execution run ${stamp || ''} for ${key}`); process.exit(1); }
const runId = `${key}/${path.basename(dir)}`;
let fails = 0;
console.log(`check-heal-diff: ${runId}\n`);

// ---------- line diff (LCS), printed as -/+ hunks ----------
function diff(a, b) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0, hunk = null;
  const flush = () => { if (hunk) out.push(`@@ -${hunk.i + 1} +${hunk.j + 1} @@`, ...hunk.lines); hunk = null; };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { flush(); i++; j++; continue; }
    hunk ||= { i, j, lines: [] };
    if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) hunk.lines.push(`-${a[i++]}`);
    else hunk.lines.push(`+${b[j++]}`);
  }
  flush();
  return out;
}
const expectLines = (s) => s.split('\n').filter((l) => l.includes('expect(')).map((l) => l.trim()).sort();
const count = (s, re) => (s.match(re) || []).length;
const SKIP = /\btest(?:\.describe)?\.(?:skip|fixme|only)\b/g;

// ---------- 1. heal/*.before vs heal/*.after (or the current file) ----------
const files = [];
const walk = async (d) => {
  for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
    const p = `${d}/${e.name}`;
    if (e.isDirectory()) await walk(p); else files.push(p);
  }
};
for (const d of ['pages', 'tests', 'support', 'config']) await walk(d);

// The expected-text file; older runs saved it as support/messages.ts.
const MESSAGES = ['config/messages.config.ts', 'support/messages.ts', 'config_messages.config.ts', 'support_messages.ts'];

const befores = (await readdir(path.join(dir, 'heal')).catch(() => [])).filter((f) => f.endsWith('.before')).sort();
if (!befores.length) console.log('No heal/*.before files in this run: nothing to compare.\n');
for (const name of befores) {
  const before = await readText(path.join(dir, 'heal', name));
  const plain = name.replace(/\.before$/, '');
  let candidates = files.filter((f) => f.replaceAll('/', '_') === plain);
  if (!candidates.length) candidates = files.filter((f) => path.basename(f) === plain);
  const afterFile = path.join(dir, 'heal', `${plain}.after`);
  let target = candidates[0], note = '';
  if (candidates.length > 1) {
    const changed = await Promise.all(candidates.map(async (f) => diff(before.split('\n'), (await readText(f)).split('\n')).length));
    target = candidates[changed.indexOf(Math.min(...changed))];
    note = ` (name matches ${candidates.join(', ')}; closest is ${target})`;
  }
  if (saveAfter && target) await writeFile(afterFile, await readText(target));
  const hasAfter = await exists(afterFile);
  const problems = [];
  let current = '';
  if (!hasAfter && !target) problems.push('the file no longer exists');
  else {
    current = hasAfter ? await readText(afterFile) : await readText(target);
    target ||= plain;
    if (MESSAGES.includes(target) && current !== before) problems.push(`${target} changed`);
    const [eb, ea] = [expectLines(before), expectLines(current)];
    if (eb.join('\n') !== ea.join('\n')) {
      const gone = eb.filter((l) => !ea.includes(l)), added = ea.filter((l) => !eb.includes(l));
      problems.push(`expect( line changed${gone.length ? `; removed: ${gone.join(' | ')}` : ''}${added.length ? `; added: ${added.join(' | ')}` : ''}`);
    }
    if (count(current, SKIP) > count(before, SKIP)) problems.push('test.skip / test.fixme / test.only added');
  }
  if (problems.length) fails++;
  console.log(`${problems.length ? 'FAIL' : 'PASS'} heal/${name} -> ${hasAfter ? `heal/${plain}.after (${target})` : `${target || '(missing)'} (no .after, comparing to current file)`}${note}`);
  for (const p of problems) console.log(`  - ${p}`);
  const d = current || hasAfter ? diff(before.split('\n'), current.split('\n')) : [];
  console.log(d.length ? d.map((l) => `    ${l}`).join('\n') : '    (no changes)');
  console.log('');
}

// ---------- 2. heal attempts per test ----------
// Entries with "run": "<KEY>/<timestamp>" belong to this run. Older entries have no "run": they count if their TC-ID is
// in this run's 04-heal-report.md and their date is the day healing started.
const max = loadConfig().maxHealAttempts ?? 3;
const memory = (await readJson('memory/heal-memory.json', [])) || [];
const healStart = (await readJson(path.join(dir, 'run.json'), {}))?.phases?.healing?.start;
const healDay = healStart ? new Date(healStart).toLocaleDateString('sv') : ''; // YYYY-MM-DD, local
const reported = tableColumn(await readText(path.join(dir, '04-heal-report.md')), 'Result');
const attempts = new Map(); // "<TC-ID> (<module file>)" -> { entries, highest }
for (const e of memory) {
  const parts = (e.signature || '').split('|');
  const tc = parts.at(-1)?.trim(), module = parts.at(-2)?.trim();
  const mine = e.run ? e.run === runId : reported.has(tc) && e.date === healDay;
  if (!tc || !mine) continue;
  const k = `${tc} (${module})`;
  const a = attempts.get(k) || { entries: 0, highest: 0 };
  a.entries++; a.highest = Math.max(a.highest, Number(e.attempt) || 0);
  attempts.set(k, a);
}
console.log(`Heal attempts (max ${max}, from memory/heal-memory.json):`);
if (!attempts.size) console.log('  none recorded for this run');
for (const [k, a] of attempts) {
  const n = Math.max(a.entries, a.highest);
  if (n > max) fails++;
  console.log(`${n > max ? 'FAIL' : 'PASS'} ${k}: ${n} attempt${n === 1 ? '' : 's'}${n > max ? ` (above ${max})` : ''}`);
}

console.log(`\nResult: ${fails ? `FAIL (${fails} problem${fails === 1 ? '' : 's'})` : 'PASS'}`);
process.exit(fails ? 1 : 0);
