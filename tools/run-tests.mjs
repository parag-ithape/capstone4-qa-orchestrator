#!/usr/bin/env node
// Runs the automated tests of one story without Claude, and keeps the results like a normal test run:
// new folder qa-runs/<KEY>/executions/<timestamp>/ with the Playwright report, results, JUnit XML, failure traces and summary.html,
// plus refreshed test-cases/<KEY>.xlsx and qa-runs/dashboard.html.
// Usage: node tools/run-tests.mjs <KEY> [more Playwright options]      (npm run qa:run -- SCRUM-6 --headed)
import { execFileSync, spawnSync } from 'node:child_process';

const [key, ...extra] = process.argv.slice(2);
if (!key) { console.error('Usage: npm run qa:run -- <KEY> [Playwright options, e.g. --headed]'); process.exit(1); }

const node = (args, env = {}) => execFileSync('node', args, { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, ...env } }).toString().trim();
// Tests-only: gets its own folder and history line, but the reviewed run (phases 3-4) stays the story's current one.
const dir = node(['tools/qa-run.mjs', 'start', 'execution', key], { QA_TESTS_ONLY: '1' });
const stamp = dir.split(/[\\/]/).pop();
console.log(`Run folder: ${dir}\n`);

// Only this story's tests: every test is tagged with its Jira key (\b so @SCRUM-6 doesn't also match @SCRUM-60).
const run = spawnSync('npx', ['playwright', 'test', '--grep', `@${key}\\b`, '--retries=0', ...extra], { stdio: 'inherit' });

node(['tools/qa-run.mjs', 'finish', 'execution', key, stamp]);
console.log(`\nResults: ${dir}/summary.html   (full report: npx playwright show-report ${dir}/report)`);
process.exit(run.status ?? 1);
