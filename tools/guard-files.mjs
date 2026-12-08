#!/usr/bin/env node
// PreToolUse hook (Edit|Write|MultiEdit|Bash|Read|Grep|Glob|LS): enforces the CLAUDE.md guardrails in code.
// Reads the hook JSON on stdin. Exit 2 = block (reason on stderr, shown to Claude); exit 0 = allow.
// Every block is logged as one JSON line to <running phase's run folder>/guardrails.jsonl,
// or to qa-runs/_guardrails.jsonl when no phase is running.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readText } from './qa-data.mjs';
import { currentRun, logBlock } from './guard-common.mjs';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
process.chdir(root); // qa-data.mjs uses paths relative to the project root

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); } // unreadable input: allow
const tool = input.tool_name || '';
const ti = input.tool_input || {};
const isBash = tool === 'Bash';
const isSearch = ['Read', 'Grep', 'Glob', 'LS'].includes(tool);
const rel = (p) => path.relative(root, path.resolve(root, p || '.')).split(path.sep).join('/');
let file = isBash ? '' : rel(ti.file_path || ti.path || '');

const run = await currentRun(); // shared with guard-budget.mjs (tools/guard-common.mjs)
const healing = run.phase === 'healing';

async function block(rule, reason) {
  await logBlock(run, { tool, file, rule, reason });
  process.stderr.write(`Blocked by guardrail "${rule}": ${reason}\n`);
  process.exit(2);
}

// Eval leak: while a fault-injection run ("eval" in run.json) has a phase open, nothing may look at eval/faults/
// (the faults, their expected causes and the original code) or the fault tools. Searches must name a folder below the root.
if (run.eval) {
  const leak = 'eval/faults/ holds the answers of the self-healing eval and is off limits while an eval run is open';
  const under = (p) => p === 'eval/faults' || p.startsWith('eval/faults/');
  const above = (p) => p === '' || p === 'eval' || p.startsWith('..'); // root, eval/ or outside: a search would reach eval/faults
  const names = (s) => /faults|inject-fault|run-fault/.test(s || '');
  if (isSearch) {
    if (under(file) || names(ti.pattern && tool === 'Glob' ? ti.pattern : '') || names(ti.glob) || names(ti.file_path))
      await block('eval-leak', `${leak}.`);
    if (tool !== 'Read' && above(file))
      await block('eval-leak', `${leak}. Search in a folder such as pages/, tests/, support/, config/ or qa-runs/ instead of the project root.`);
  }
  if (isBash && ti.command) {
    for (const seg of ti.command.split(/&&|\|\||[;|\n]/)) {
      const tokens = seg.trim().split(/\s+/);
      if (names(seg) || tokens.some((t) => /^['"]?(\.\/)?eval(\/|['"]?$)/.test(t)))
        await block('eval-leak', `${leak}.`);
      // Recursive searches must stay below the root (pages/, tests/, ...): grep -r ., find ., rg PATTERN (no path), ls -R ...
      const recursive = /^(rg|ag|tree)$/.test(tokens[0]) || (tokens[0] === 'grep' && tokens.some((t) => /^-\w*[rR]/.test(t)))
        || tokens[0] === 'find' || (tokens[0] === 'ls' && tokens.some((t) => /^-\w*R/.test(t)));
      const SAFE = /^['"]?(\.\/)?(pages|tests|support|config|qa-runs|test-results|playwright-report|memory|templates|inputs|tools|test-cases)(\/|['"]?$)/;
      const rootish = tokens.some((t) => /^['"]?(\.|\.\/|\*|\/|~)['"]?$/.test(t) || t.startsWith(root));
      if (recursive && (rootish || !tokens.some((t) => SAFE.test(t))))
        await block('eval-leak', `${leak}. Recursive searches must name a folder such as pages/, tests/ or support/.`);
    }
  }
}
if (isSearch || (isBash ? !ti.command : !['Edit', 'Write', 'MultiEdit'].includes(tool) || !ti.file_path)) process.exit(0);

// Bash: block only a write pattern whose target is a protected path. Reads (cat, grep, diff, node scripts/..., ...) pass.
if (isBash) {
  const names = ['\\.env(?![\\w.-])', 'scripts/[^\\s\'"|;&>]*', 'playwright\\.config\\.ts', 'package\\.json', ...(healing ? ['config/messages\\.config\\.ts'] : [])];
  const P = `['"]?((?:[^\\s'"|;&>]*/)?(?:${names.join('|')}))['"]?`; // optional dir prefix (absolute paths, ./)
  const writes = [
    ['redirect', new RegExp(`>>?\\s*${P}`)],
    ['tee', new RegExp(`\\btee\\b[^|;&]*?\\s${P}`)],
    ['sed -i', new RegExp(`\\bsed\\b(?=[^|;&]*\\s-i)[^|;&]*\\s${P}`)],
    ['rm', new RegExp(`\\brm\\b[^|;&]*?\\s${P}`)],
    ['cp/mv', new RegExp(`\\b(?:cp|mv)\\b[^|;&]*\\s${P}\\s*$`)], // target = last argument only
  ];
  for (const seg of ti.command.split(/&&|\|\||[;|\n]/)) {
    for (const [kind, re] of writes) {
      const m = seg.trimEnd().match(re);
      if (m) { file = m[1]; await block('bash-write', `Bash ${kind} targets protected path ${m[1]} (CLAUDE.md rules 7 and 9).`); }
    }
  }
  process.exit(0);
}

// Rule 1: protected files, always.
if (file === '.env' || file.startsWith('scripts/')) await block('protected-file', `${file} must not be edited (CLAUDE.md rule 9).`);
if (file === 'playwright.config.ts' || file === 'package.json')
  await block('protected-file', `${file} is changed only when a human asks; ask them to edit it (CLAUDE.md rule 9).`);

if (healing) {
  // Rule 2: expected texts are frozen while healing.
  if (file === 'config/messages.config.ts') await block('heal-messages', 'Healing never changes config/messages.config.ts (CLAUDE.md rule 7).');
  // Rules 3-4 apply to code only; reports such as 04-heal-report.md quote expect( lines in their diffs.
  if (!/\.(ts|js|mjs)$/.test(file)) process.exit(0);

  // Old vs new text of this edit (Write compares against the file on disk).
  const pairs = tool === 'Write' ? [[await readText(file), ti.content || '']]
    : tool === 'Edit' ? [[ti.old_string || '', ti.new_string || '']]
    : (ti.edits || []).map((e) => [e.old_string || '', e.new_string || '']);
  const count = (s, re) => (s.match(re) || []).length;
  const expectLines = (s) => s.split('\n').filter((l) => l.includes('expect(')).map((l) => l.trim()).sort().join('\n');

  for (const [before, after] of pairs) {
    // Rule 3: no new skip/fixme.
    const skip = /\btest(?:\.describe)?\.(?:skip|fixme)\b/g;
    if (count(after, skip) > count(before, skip)) await block('heal-skip', 'Healing never adds test.skip or test.fixme (CLAUDE.md rule 7).');
    // Rule 4: lines with expect( must stay exactly the same.
    if (expectLines(before) !== expectLines(after))
      await block('heal-expect', 'Healing never changes an expect() line; fix the locator in the page object instead (CLAUDE.md rule 7).');
  }
}
process.exit(0);
