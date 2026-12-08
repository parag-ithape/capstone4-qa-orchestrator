#!/usr/bin/env node
// Exports the latest qa-runs/<KEY>/analysis/<timestamp>/02-test-cases.md to test-cases/<KEY>.xlsx (manual test case sheet + summary).
// Usage: node tools/export-test-cases.mjs <JIRA-KEY>        (npm run export:testcases -- SCRUM-6)
// Re-running keeps what testers typed in the execution columns (matched by Test Case ID).
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { exists, readText, readJson, parseTestCases, parseRequirements, findAutomatedTests, parseResults, runFolder } from './qa-data.mjs';
import { PHASES } from './token-usage.mjs';

const key = process.argv[2];
if (!key) { console.error('Usage: node tools/export-test-cases.mjs <JIRA-KEY>'); process.exit(1); }
// Latest analysis run (or the one given as 2nd argument).
const workDir = await runFolder(key, 'analysis', process.argv[3]);
if (!workDir || !(await exists(path.join(workDir, '02-test-cases.md')))) {
  console.error(`No 02-test-cases.md in the latest analysis run of ${key}`); process.exit(1);
}
const analysisRun = path.basename(workDir);
const outFile = path.join('test-cases', `${key}.xlsx`);

// ---------- test cases, requirements, automated tests ----------
const md = await readText(path.join(workDir, '02-test-cases.md'));
const status = (md.match(/^Status:\s*(\S+)/m) || [])[1] || '';
const testDataNote = (md.match(/^Test data:\s*(.+)$/m) || [])[1] || '';
const cases = parseTestCases(md);
if (!cases.length) { console.error(`No test cases found in ${workDir}/02-test-cases.md`); process.exit(1); }
const { scope, reqs } = parseRequirements(await readText(path.join(workDir, '01-requirements.md')));
const automated = await findAutomatedTests(key);

// ---------- latest automated run (if any) ----------
// Newest run with results (a tests-only run counts too); falls back to the current reviewed run.
const execRuns = (await readdir(path.join('qa-runs', key, 'executions')).catch(() => [])).sort().reverse();
let execDir = '';
for (const r of execRuns) if (await exists(path.join('qa-runs', key, 'executions', r, 'results.json'))) { execDir = path.join('qa-runs', key, 'executions', r); break; }
if (!execDir) execDir = await runFolder(key, 'execution');
const lastRun = execDir ? path.basename(execDir) : '';
const lastResults = execDir ? parseResults(await readJson(path.join(execDir, 'results.json'))) : new Map();
const RESULT_LABEL = { passed: 'Passed', failed: 'Failed', flaky: 'Flaky', skipped: 'Skipped' };

// ---------- keep testers' entries from an existing file ----------
const MANUAL = ['Actual Result', 'Status', 'Executed By', 'Execution Date', 'Comments'];
const kept = new Map();
if (await exists(outFile)) {
  const old = new ExcelJS.Workbook();
  await old.xlsx.readFile(outFile);
  const ws = old.getWorksheet('Test Cases');
  if (ws) {
    const header = ws.getRow(1).values;
    const col = (name) => header.indexOf(name);
    ws.eachRow((row, n) => {
      if (n === 1) return;
      const id = row.getCell(col('Test Case ID')).text;
      if (id) kept.set(id, Object.fromEntries(MANUAL.map((h) => [h, col(h) > 0 ? row.getCell(col(h)).value : null])));
    });
  }
}

// ---------- build the workbook ----------
const FONT = { name: 'Arial', size: 10 };
const HEAD_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
const INPUT_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
const BORDER = { top: { style: 'thin', color: { argb: 'FFBFBFBF' } }, left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
  bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } }, right: { style: 'thin', color: { argb: 'FFBFBFBF' } } };

const wb = new ExcelJS.Workbook();
wb.creator = 'QA orchestrator';
wb.calcProperties.fullCalcOnLoad = true;

// Sheet 1: Test Cases
const ws = wb.addWorksheet('Test Cases', { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
const columns = [
  ['Test Case ID', 18], ['Jira Key', 11], ['Requirement ID', 18], ['Module', 14], ['Scenario', 10], ['Group', 22],
  ['Test Case Title', 42], ['Type', 7], ['Priority', 9], ['Preconditions', 24], ['Test Data', 24],
  ['Test Steps', 55], ['Expected Result', 48], ['Origin', 10], ['Automated', 10], ['Automation File', 28], ['Last Automated Result', 12], ['Last Run', 19],
  ['Actual Result', 30], ['Status', 11], ['Executed By', 14], ['Execution Date', 14], ['Comments', 30],
];
ws.columns = columns.map(([header, width]) => ({ header, key: header, width }));
const headerRow = ws.getRow(1);
headerRow.height = 30;
headerRow.eachCell((c) => {
  const manual = MANUAL.includes(c.value);
  c.font = { ...FONT, bold: true, color: { argb: manual ? 'FF000000' : 'FFFFFFFF' } };
  c.fill = manual ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFD966' } } : HEAD_FILL;
  c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  c.border = BORDER;
});

const plain = (text) => text.replace(/`/g, '');
const dataValues = (steps) => [...new Set(steps.flatMap((s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1])).filter((v) => !v.startsWith('/')))];
for (const tc of cases) {
  const auto = automated.get(tc.id);
  const k = kept.get(tc.id) || {};
  const row = ws.addRow({
    'Test Case ID': tc.id,
    'Jira Key': key,
    'Requirement ID': tc.covers,
    'Module': auto?.module || '',
    'Scenario': auto?.scenario || '',
    'Group': tc.group,
    'Test Case Title': plain(tc.title),
    'Type': tc.type,
    'Priority': tc.priority,
    'Preconditions': plain(tc.preconditions),
    'Test Data': dataValues(tc.steps).join('\n'),
    'Test Steps': tc.steps.map((s, i) => `${i + 1}. ${plain(s)}`).join('\n'),
    'Expected Result': tc.expected.map((e) => `• ${plain(e)}`).join('\n'),
    'Origin': tc.origin,
    'Automated': auto ? 'Yes' : 'No',
    'Automation File': auto?.file || '',
    'Last Automated Result': RESULT_LABEL[lastResults.get(tc.id)?.status] || (auto ? 'Not run yet' : ''),
    'Last Run': lastResults.has(tc.id) ? lastRun : '',
    'Actual Result': k['Actual Result'] ?? null,
    'Status': k['Status'] ?? 'Not Run',
    'Executed By': k['Executed By'] ?? null,
    'Execution Date': k['Execution Date'] ?? null,
    'Comments': k['Comments'] ?? null,
  });
  row.eachCell({ includeEmpty: true }, (c, n) => {
    c.font = FONT;
    c.alignment = { vertical: 'top', wrapText: true };
    c.border = BORDER;
    if (MANUAL.includes(columns[n - 1][0])) c.fill = INPUT_FILL;
  });
}
const last = ws.rowCount;
const colLetter = (name) => ws.getColumn(columns.findIndex(([h]) => h === name) + 1).letter;
ws.autoFilter = { from: 'A1', to: { row: 1, column: columns.length } };
for (let r = 2; r <= last; r++) {
  ws.getCell(`${colLetter('Status')}${r}`).dataValidation = {
    type: 'list', allowBlank: true, formulae: ['"Not Run,Pass,Fail,Blocked,Skipped"'],
    showErrorMessage: true, errorTitle: 'Status', error: 'Pick Not Run, Pass, Fail, Blocked or Skipped.',
  };
  ws.getCell(`${colLetter('Execution Date')}${r}`).numFmt = 'yyyy-mm-dd';
}

// Sheet 2: Summary (all counts are formulas over the Test Cases sheet)
const sum = wb.addWorksheet('Summary');
sum.columns = [{ width: 30 }, { width: 16 }, { width: 70 }];
const TC = `'Test Cases'`;
const rng = (name) => `${TC}!$${colLetter(name)}$2:$${colLetter(name)}$${last}`;
let r = 1;
const put = (a, b, c, style = {}) => {
  const row = sum.getRow(r++);
  [a, b, c].forEach((v, i) => {
    if (v === undefined) return;
    const cell = row.getCell(i + 1);
    cell.value = v;
    cell.font = { ...FONT, ...style.font };
    if (style.fill) cell.fill = style.fill;
    cell.alignment = { vertical: 'top', wrapText: true };
    if (style.border !== false) cell.border = BORDER;
    if (style.numFmt && i === 1) cell.numFmt = style.numFmt;
  });
  return row;
};
const head = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: HEAD_FILL };
const title = (t) => { r++; put(t, 'Count', 'How it is counted', head); };

sum.getCell('A1').value = `Test case summary: ${key}`;
sum.getCell('A1').font = { ...FONT, size: 14, bold: true };
r = 3;
put('Jira story', scope || key);
put('Analysis run', analysisRun);
put('Test cases file', `${workDir}/02-test-cases.md (Status: ${status})`);
if (/^APPROVED-AUTO/i.test(status)) put('Review needed', 'Auto run: produced end to end without human approval. Please check the outputs.', undefined, { fill: INPUT_FILL, font: { bold: true } });
put('Exported', new Date().toISOString().slice(0, 10));
if (testDataNote) put('Test data note', testDataNote.replace(/`/g, ''));

title('Totals');
put('Total test cases', { formula: `COUNTA(${rng('Test Case ID')})` }, 'All rows in Test Cases');
put('Automated', { formula: `COUNTIF(${rng('Automated')},"Yes")` }, 'Automated = Yes');
put('Manual only', { formula: `COUNTIF(${rng('Automated')},"No")` }, 'Automated = No');
put('Automation coverage', { formula: `IFERROR(B${r - 2}/B${r - 3},0)` }, 'Automated / Total', { numFmt: '0%' });

const breakdown = (label, colName, values) => {
  title(label);
  for (const v of values) put(v, { formula: `COUNTIF(${rng(colName)},"${v}")` }, `${colName} = ${v}`);
};
breakdown('By priority', 'Priority', ['High', 'Medium', 'Low']);
breakdown('By type', 'Type', ['UI', 'API', 'DB']);
breakdown('By scenario', 'Scenario', ['Valid', 'Invalid']);
breakdown('By module', 'Module', [...new Set(cases.map((c) => automated.get(c.id)?.module).filter(Boolean))]);
breakdown(`Last automated run (${lastRun || 'none yet'})`, 'Last Automated Result', ['Passed', 'Failed', 'Flaky', 'Skipped', 'Not run yet']);
put('Automated pass rate', {
  formula: `IFERROR(COUNTIF(${rng('Last Automated Result')},"Passed")/(COUNTIF(${rng('Last Automated Result')},"Passed")+COUNTIF(${rng('Last Automated Result')},"Failed")+COUNTIF(${rng('Last Automated Result')},"Flaky")),0)`,
}, 'Passed / (Passed + Failed + Flaky)', { numFmt: '0%' });
breakdown('Manual execution status', 'Status', ['Not Run', 'Pass', 'Fail', 'Blocked', 'Skipped']);
put('Manual pass rate (of executed)', {
  formula: `IFERROR(COUNTIF(${rng('Status')},"Pass")/(COUNTA(${rng('Test Case ID')})-COUNTIF(${rng('Status')},"Not Run")),0)`,
}, 'Pass / (Total - Not Run)', { numFmt: '0%' });

if (reqs.length) {
  r++;
  put('Requirement', 'Test cases', 'Requirement text (from 01-requirements.md)', head);
  for (const q of reqs) {
    // Match the REQ-ID as a whole entry in the Requirement ID column (cells can list several, comma separated).
    put(q.id, { formula: `SUMPRODUCT(--ISNUMBER(SEARCH(", ${q.id},",", "&${rng('Requirement ID')}&",")))` }, q.text);
  }
  put('Requirements with no test case', {
    formula: `COUNTIF(B${r - reqs.length}:B${r - 1},0)`,
  }, 'Should be 0, or listed under "Not covered" in 02-test-cases.md');
}

// Token usage per phase (values from run.json "tokens", written by tools/token-usage.mjs).
const phaseTokens = {
  ...((await readJson(path.join(workDir, 'run.json'), {})).tokens || {}),
  ...(execDir ? (await readJson(path.join(execDir, 'run.json'), {})).tokens || {} : {}),
};
const tokenPhases = Object.keys(PHASES).filter((p) => phaseTokens[p]);
if (tokenPhases.length) {
  r++;
  put('Token usage (Claude)', 'Total tokens', 'Calls · new input · cache read · output', head);
  const first = r;
  for (const p of tokenPhases) {
    const t = phaseTokens[p];
    put(PHASES[p].label, t.total, `${t.calls} calls · ${(t.input + t.cacheWrite).toLocaleString()} new input · ${t.cacheRead.toLocaleString()} cache read · ${t.output.toLocaleString()} output`, { numFmt: '#,##0' });
  }
  put('All phases', { formula: `SUM(B${first}:B${r - 1})` }, `Analysis ${analysisRun}${lastRun ? `, execution ${lastRun}` : ''}. From Claude Code's local logs (npm run usage -- ${key}).`, { font: { bold: true }, numFmt: '#,##0' });
}

r++;
put('How to use', undefined, undefined, { font: { bold: true }, border: false });
put('Yellow columns', undefined, 'Testers fill in Actual Result, Status (drop-down), Executed By, Execution Date and Comments.', { border: false });
put('Re-export', undefined, `npm run export:testcases -- ${key}  (keeps the yellow columns, refreshes the rest from 02-test-cases.md)`, { border: false });

await mkdir('test-cases', { recursive: true });
await wb.xlsx.writeFile(outFile);
console.log(`Wrote ${outFile}: ${cases.length} test cases, ${[...automated.keys()].filter((k) => cases.some((c) => c.id === k)).length} automated, ${reqs.length} requirements.`);
