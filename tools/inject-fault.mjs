#!/usr/bin/env node
// Puts one fault from eval/faults/faults.json into the code (for the self-healing eval) and takes it out again.
//
// Usage: node tools/inject-fault.mjs list
//        node tools/inject-fault.mjs apply <id>       backs up pages/, tests/, support/, config/, then makes the change
//        node tools/inject-fault.mjs restore <id>     puts every backed-up file back (also any fix the healer made)
//        node tools/inject-fault.mjs restore-all      same, for whatever fault is active
// Only one fault can be active at a time (eval/faults/.active.json). Backups are in eval/faults/backup/.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
import path from 'node:path';

const FAULTS = 'eval/faults/faults.json';
const ACTIVE = 'eval/faults/.active.json';
const BACKUP = 'eval/faults/backup';
const TREES = ['pages', 'tests', 'support', 'config'];
const [cmd, id] = process.argv.slice(2);

const faults = JSON.parse(readFileSync(FAULTS, 'utf8'));
const active = existsSync(ACTIVE) ? JSON.parse(readFileSync(ACTIVE, 'utf8')) : null;
const fail = (msg) => { console.error(msg); process.exit(1); };
const filesIn = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }) : [])
  .flatMap((e) => (e.isDirectory() ? filesIn(path.join(d, e.name)) : [path.join(d, e.name)]));
const occurrences = (text, s) => text.split(s).length - 1;

function restore() {
  if (!active) { console.log('No fault is active.'); return; }
  const backed = filesIn(BACKUP).map((f) => path.relative(BACKUP, f));
  const changed = backed.filter((f) => !existsSync(f) || readFileSync(f, 'utf8') !== readFileSync(path.join(BACKUP, f), 'utf8'));
  for (const f of changed) { mkdirSync(path.dirname(f), { recursive: true }); copyFileSync(path.join(BACKUP, f), f); }
  const extra = TREES.flatMap(filesIn).filter((f) => !backed.includes(f));
  rmSync(BACKUP, { recursive: true, force: true });
  rmSync(ACTIVE, { force: true });
  console.log(`Restored ${active.id}: ${changed.length ? changed.join(', ') : 'nothing had changed'}`);
  if (extra.length) console.log(`New files since apply (not removed, check them): ${extra.join(', ')}`);
}

if (cmd === 'list') {
  console.log('| ID | Type | Story | Tests | File | Expected cause | Should heal |\n|---|---|---|---|---|---|---|');
  for (const f of faults) {
    console.log(`| ${f.id}${active?.id === f.id ? ' (active)' : ''} | ${f.type} | ${f.story} | ${f.tests.join(', ')} | ${f.file} | ${f.expectedCause} | ${f.shouldHeal ? 'yes' : 'no'} |`);
  }
} else if (cmd === 'apply') {
  const fault = faults.find((f) => f.id === id) || fail(`No fault ${id} in ${FAULTS}.`);
  if (active) fail(`Fault ${active.id} is still active. Restore it first: node tools/inject-fault.mjs restore ${active.id}`);
  const text = readFileSync(fault.file, 'utf8');
  const n = occurrences(text, fault.find);
  if (n !== 1) fail(`${fault.id}: "find" occurs ${n} times in ${fault.file} (must be exactly once). Nothing changed.`);
  rmSync(BACKUP, { recursive: true, force: true });
  for (const f of TREES.flatMap(filesIn)) { mkdirSync(path.join(BACKUP, path.dirname(f)), { recursive: true }); copyFileSync(f, path.join(BACKUP, f)); }
  writeFileSync(fault.file, text.replace(fault.find, fault.replace));
  writeFileSync(ACTIVE, JSON.stringify({ id: fault.id, file: fault.file, appliedAt: new Date().toISOString() }, null, 2) + '\n');
  console.log(`Applied ${fault.id} (${fault.type}) to ${fault.file}. Affected: ${fault.tests.join(', ')} (${fault.story}).`);
} else if (cmd === 'restore') {
  if (!id) fail('Usage: node tools/inject-fault.mjs restore <id>');
  if (active && active.id !== id) fail(`The active fault is ${active.id}, not ${id}.`);
  restore();
} else if (cmd === 'restore-all') {
  restore();
} else {
  fail('Usage: node tools/inject-fault.mjs list | apply <id> | restore <id> | restore-all');
}
