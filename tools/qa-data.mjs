// Shared readers for the QA run files. Used by export-test-cases.mjs and run-summary.mjs.
import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';

export const exists = (p) => access(p).then(() => true, () => false);
export const readText = (p) => readFile(p, 'utf8').catch(() => '');
export const readJson = async (p, fallback = null) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return fallback; } };
export const TC_ID = /TC-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+/; // also Jira-style prefixes: TC-SCRUM-12-001

/** Test cases from 02-test-cases.md. */
export function parseTestCases(md) {
  const cases = [];
  let group = '';
  let cur = null;
  let section = '';
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^### \d+\.\s+(.+)$/))) { group = m[1].trim(); continue; }
    if ((m = line.match(/^#### [\d.]+\s+(TC-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+)\s+(.+)$/))) {
      cur = { id: m[1], title: m[2].trim(), group, type: '', priority: '', covers: '', origin: '', preconditions: '', steps: [], expected: [] };
      cases.push(cur); section = ''; continue;
    }
    if (!cur) continue;
    if (line.startsWith('**Type:**')) {
      const field = (name) => (line.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*([^|]+)`)) || [])[1]?.trim() || '';
      Object.assign(cur, { type: field('Type'), priority: field('Priority'), covers: field('Covers'), origin: field('Origin') });
      continue;
    }
    if ((m = line.match(/^\*\*Preconditions:\*\*\s*(.*)$/))) { cur.preconditions = m[1].trim(); section = 'pre'; continue; }
    if (/^\*\*Steps:\*\*/.test(line)) { section = 'steps'; continue; }
    if (/^\*\*Expected Results?:\*\*/.test(line)) { section = 'expected'; continue; }
    if (/^#{1,3} /.test(line)) { cur = null; continue; }
    if (section === 'steps' && (m = line.match(/^\s*\d+\.\s+(.+)$/))) cur.steps.push(m[1].trim());
    if (section === 'expected' && (m = line.match(/^\s*[-*]\s+(.+)$/))) cur.expected.push(m[1].trim());
  }
  return cases;
}

/** Scope line and requirement rows from 01-requirements.md. */
export function parseRequirements(md) {
  const scope = (md.match(/^Scope:\s*(.+)$/m) || [])[1] || '';
  const reqs = [];
  for (const m of md.matchAll(/^\|\s*(REQ-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+)\s*\|\s*([^|]+)\|\s*([^|]*)\|\s*([^|]*)\|/gm)) {
    reqs.push({ id: m[1], text: m[2].trim(), type: m[3].trim(), priority: m[4].trim() });
  }
  return { scope, reqs };
}

/** TC-ID -> { file, module, scenario } from the module files in tests/ui|api|db.
 *  With a Jira key, only tests tagged @<key> count (stories can reuse the same TC-IDs, e.g. SCRUM-6 and SCRUM-7). */
export async function findAutomatedTests(key) {
  const tag = key ? new RegExp(`['"\`]@${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`) : null;
  const automated = new Map();
  for (const dir of ['tests/ui', 'tests/api', 'tests/db']) {
    const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.spec.ts'));
    for (const f of files) {
      const file = `${dir}/${f}`;
      let module = '';
      let scenario = '';
      for (const l of (await readText(file)).split('\n')) {
        const d = l.match(/test\.describe\(\s*['"`]([^'"`]+)['"`]/);
        if (d) {
          if (/^(valid|invalid) scenarios$/i.test(d[1])) scenario = d[1].replace(/ scenarios$/i, '');
          else if (!module) module = d[1];
        }
        const t = l.match(/test\(\s*['"`](TC-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+)/);
        if (t && (!tag || tag.test(l))) automated.set(t[1], { file, module, scenario });
      }
    }
  }
  return automated;
}

/** TC-ID -> { status, duration, error, screenshot } from a Playwright JSON report. status: passed | failed | flaky | skipped */
export function parseResults(results) {
  const out = new Map();
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      const id = (spec.title.match(TC_ID) || [])[0];
      if (!id) continue;
      for (const t of spec.tests || []) {
        const last = (t.results || []).at(-1) || {};
        const status = { expected: 'passed', unexpected: 'failed', flaky: 'flaky', skipped: 'skipped' }[t.status] || t.status;
        const error = (last.error?.message || last.errors?.[0]?.message || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n')[0];
        const shot = (last.attachments || []).find((a) => a.contentType === 'image/png' && a.path)?.path || '';
        out.set(id, { status, duration: (t.results || []).reduce((s, r) => s + (r.duration || 0), 0), error, screenshot: shot });
      }
    }
    for (const s of suite.suites || []) walk(s);
  };
  for (const s of results?.suites || []) walk(s);
  return out;
}

/** TC-ID -> value of a column in a markdown table (e.g. "Likely cause" in 03, "Result" in 04). */
export function tableColumn(md, column) {
  const out = new Map();
  let idx = -1;
  for (const line of md.split('\n')) {
    if (!line.startsWith('|')) { idx = -1; continue; }
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells[0] === 'TC-ID') { idx = cells.indexOf(column); continue; }
    const id = (cells[0].match(TC_ID) || [])[0];
    if (id && idx > 0) out.set(id, cells[idx]);
  }
  return out;
}

/** Path of the latest (or given) analysis/execution folder for a story, from qa-runs/<KEY>/LATEST.json. */
export async function runFolder(key, kind, stamp) {
  const base = path.join('qa-runs', key, kind === 'analysis' ? 'analysis' : 'executions');
  if (stamp) return path.join(base, stamp);
  const latest = (await readJson(path.join('qa-runs', key, 'LATEST.json'), {}))[kind];
  if (latest && (await exists(path.join(base, latest)))) return path.join(base, latest);
  const all = (await readdir(base).catch(() => [])).sort();
  return all.length ? path.join(base, all.at(-1)) : '';
}
