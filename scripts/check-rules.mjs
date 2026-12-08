// Quick rule check for generated tests. Usage: node scripts/check-rules.mjs [folder]   (default: tests)
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p));
    else if (p.endsWith('.spec.ts') && e.name !== 'seed.spec.ts') out.push(p);
  }
  return out;
}

const rules = [
  ['has expect()', (s) => /expect\s*\(/.test(s)],
  ['has TC-ID', (s) => /TC-[A-Z0-9]+-\d+/.test(s)],
  ['no waitForTimeout', (s) => !/waitForTimeout\s*\(/.test(s)],
  ['no XPath', (s) => !/xpath=|locator\(\s*['"`]\/\//.test(s)],
  ['no skip/fixme/only', (s) => !/test\.(skip|fixme|only)\s*\(/.test(s)],
];

const files = await walk(process.argv[2] ?? 'tests');
if (!files.length) { console.log('No test files found.'); process.exit(0); }
let bad = 0;
for (const f of files) {
  const s = await readFile(f, 'utf8');
  const failed = rules.filter(([, ok]) => !ok(s)).map(([name]) => name);
  console.log(failed.length ? `FAIL ${f}: ${failed.join(', ')}` : `PASS ${f}`);
  if (failed.length) bad++;
}
process.exit(bad ? 1 : 0);
