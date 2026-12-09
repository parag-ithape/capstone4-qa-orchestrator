#!/usr/bin/env node
// Runs the @smoke tests. If any fail, heals them story by story with the normal agents, then runs @smoke again.
//
//   node tools/smoke-heal.mjs [--grep <tag>]      default tag @smoke (e.g. --grep @regression)
//
// For each story with a failed test (its @<KEY> tag): node tools/orchestrate.mjs <KEY> --heal-failed
//   -> that story's tests run again in their own run folder -> /classify-failures -> /heal-tests (LOCATOR / TIMING / TEST_DATA only).
// No human approval in between: the files get Status: APPROVED-AUTO. APP_BUG / ENVIRONMENT / UNKNOWN are reported, not healed.
// The heal rules still apply: no expect() or messages.config.ts change, no skip/fixme, max 3 attempts (tools/check-heal-diff.mjs).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const i = args.indexOf('--grep');
const TAG = i >= 0 ? args[i + 1] : '@smoke';
const RESULTS = 'test-results/results.json';

function runTag() {
  spawnSync('npx', ['playwright', 'test', '--grep', TAG, '--retries=0'], { stdio: 'inherit' });
  let data;
  try { data = JSON.parse(readFileSync(RESULTS, 'utf8')); } catch { console.error(`No ${RESULTS}: the run did not finish.`); process.exit(1); }
  const failed = [];
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      if (spec.ok) continue;
      const text = `${spec.title} ${(spec.tags || []).map((t) => (t.startsWith('@') ? t : `@${t}`)).join(' ')}`;
      failed.push({ title: spec.title, file: spec.file, key: (text.match(/@([A-Z][A-Z0-9]+-\d+)\b/) || [])[1] || '' });
    }
    (suite.suites || []).forEach(walk);
  };
  (data.suites || []).forEach(walk);
  return { stats: data.stats || {}, failed };
}

const line = '='.repeat(78);
console.log(`${line}\nSMOKE + HEAL: running ${TAG}\n${line}`);
const first = runTag();
if (!first.failed.length) { console.log(`\nAll ${TAG} tests passed (${first.stats.expected ?? 0}). Nothing to heal.`); process.exit(0); }

const noKey = first.failed.filter((f) => !f.key);
const keys = [...new Set(first.failed.filter((f) => f.key).map((f) => f.key))];
console.log(`\n${first.failed.length} ${TAG} test(s) failed:`);
for (const f of first.failed) console.log(`  - [${f.key || 'no story tag'}] ${f.title} (${f.file})`);
if (noKey.length) console.log(`${noKey.length} failed test(s) have no @<KEY> tag, so they can't be matched to a story and are not healed.`);

const outcome = {};
for (const key of keys) {
  console.log(`\n${line}\nHealing ${key}\n${line}`);
  outcome[key] = spawnSync('node', ['tools/orchestrate.mjs', key, '--heal-failed'], { stdio: 'inherit' }).status;
}

console.log(`\n${line}\nRunning ${TAG} again after healing\n${line}`);
const after = runTag();
console.log(`\n${line}\nSMOKE + HEAL summary`);
console.log(`  before: ${first.stats.expected ?? 0} passed, ${first.failed.length} failed`);
for (const key of keys) console.log(`  ${key}: ${outcome[key] === 0 ? 'healed' : outcome[key] === 3 ? 'stopped for a human (see qa-runs/' + key + '/orchestrate.log)' : 'not fully healed (APP_BUG / ENVIRONMENT / UNKNOWN or still failing; see its 03/04)'}`);
console.log(`  after:  ${after.stats.expected ?? 0} passed, ${after.failed.length} failed`);
for (const f of after.failed) console.log(`    still failing: [${f.key || 'no story tag'}] ${f.title}`);
console.log(`⚠ AUTO HEAL: no human approved this. Check each story's 03/04 and the code changes (git diff) before committing.\n${line}`);
process.exit(after.failed.length ? 1 : 0);
