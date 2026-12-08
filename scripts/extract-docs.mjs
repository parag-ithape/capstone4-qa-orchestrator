#!/usr/bin/env node
// Turns PDF/DOCX files into plain markdown so agents can read and cite them.
// Usage: node scripts/extract-docs.mjs <feature>
// Reads inputs/<feature>/*.pdf|*.docx, writes work/<feature>/sources/<file>.md
// PDF text gets [[Page N]] markers, DOCX text gets [[Section: ...]] markers.

import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const pkgVersion = (name) => require(`${name}/package.json`).version;

const SUPPORTED = { '.pdf': 'pdf', '.docx': 'docx' };
const MAGIC = { pdf: Buffer.from('%PDF-'), docx: Buffer.from([0x50, 0x4b, 0x03, 0x04]) };

function fail(message) {
  console.error(`EXTRACT_ERROR: ${message}`);
  process.exit(1);
}

// ---------- PDF ----------
async function extractPdf(buf, warnings) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({
    data: new Uint8Array(buf),
    isEvalSupported: false,   // never evaluate code embedded in the document
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  }).promise;
  const out = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let text = '';
      for (const item of content.items) {
        if (typeof item.str !== 'string') continue;
        text += item.str;
        if (item.hasEOL) text += '\n';
      }
      text = text.split('\n').map((l) => l.replace(/[ \t]+$/g, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      if (!text) {
        warnings.push(`Page ${n} has no extractable text (scanned image?). OCR is not supported; content of this page is NOT available to the Requirements Agent.`);
        out.push(`[[Page ${n}: NO EXTRACTABLE TEXT]]`, '');
      } else {
        out.push(`[[Page ${n}]]`, text, '');
      }
      page.cleanup();
    }
    return { body: out.join('\n'), units: doc.numPages, unitName: 'pages', extractor: `pdfjs-dist@${pkgVersion('pdfjs-dist')}` };
  } finally {
    await doc.destroy();
  }
}

// ---------- DOCX ----------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENTITIES[e.toLowerCase()] ?? m;
});

// Convert mammoth's (simple, well-formed) HTML into marked-up text with a token stream.
function docxHtmlToText(html, warnings) {
  const lines = [];
  const headings = [];       // current heading path, index = level - 1
  let buf = '';
  let listDepth = 0;
  let row = null;            // array of cells while inside <tr>
  let inCell = false;
  let images = 0;
  let sawHeading = false;
  let sawContentBeforeHeading = false;

  const emit = (line) => {
    if (!sawHeading && line.trim()) sawContentBeforeHeading = true;
    lines.push(line);
  };
  const flush = () => {
    const t = buf.replace(/\s+/g, ' ').trim();
    buf = '';
    if (!t) return;
    emit(listDepth > 0 ? `${'  '.repeat(listDepth - 1)}- ${t}` : t);
    if (listDepth === 0) lines.push('');
  };

  const re = /<(\/?)([a-z0-9]+)\b[^>]*?(\/?)>|([^<]+)/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) { buf += decode(m[4]); continue; }
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const h = /^h([1-6])$/.exec(tag);
    if (h) {
      const level = Number(h[1]);
      if (!closing) { if (!inCell) flush(); continue; }
      const title = buf.replace(/\s+/g, ' ').trim(); buf = '';
      if (!title) continue;
      headings.length = level - 1;
      headings[level - 1] = title;
      sawHeading = true;
      lines.push('', `[[Section: ${headings.filter(Boolean).join(' > ')}]]`, `${'#'.repeat(level)} ${title}`, '');
      continue;
    }
    switch (tag) {
      case 'p': case 'li': case 'br':
        if (inCell) buf += ' '; else flush();
        break;
      case 'ul': case 'ol':
        if (!inCell) { flush(); listDepth += closing ? -1 : 1; if (closing && listDepth === 0) lines.push(''); }
        break;
      case 'tr':
        if (!closing) { flush(); row = []; }
        else if (row) { emit(`| ${row.join(' | ')} |`); row = null; }
        break;
      case 'td': case 'th':
        if (!closing) { inCell = true; buf = ''; }
        else { row?.push(buf.replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')); buf = ''; inCell = false; }
        break;
      case 'table':
        if (closing) lines.push('');
        else flush();
        break;
      case 'img':
        images++;
        break;
      default:
        break; // inline formatting (strong, em, a, sup, ...) contributes text only
    }
  }
  flush();

  if (!sawHeading) warnings.push('No Word heading styles found; no [[Section]] markers could be produced. Citations must use surrounding text context.');
  if (images) warnings.push(`${images} embedded image(s) not extracted; any requirement text inside images is NOT available.`);
  let body = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (sawHeading && sawContentBeforeHeading) body = `[[Section: (before first heading)]]\n${body}`;
  return { body, sections: lines.filter((l) => l.startsWith('[[Section:')).length };
}

async function extractDocx(buf, warnings) {
  const mammoth = (await import('mammoth')).default;
  const result = await mammoth.convertToHtml({ buffer: buf }, { convertImage: mammoth.images.imgElement(() => ({ src: '' })) });
  const unmappedStyles = [];
  for (const msg of result.messages) {
    const style = /^Unrecognised paragraph style: '([^']*)'/.exec(msg.message)?.[1];
    if (style !== undefined) unmappedStyles.push(style);
    else warnings.push(`mammoth ${msg.type}: ${msg.message}`);
  }
  if (unmappedStyles.length) warnings.push(`Paragraph styles extracted as body text (not headings): ${[...new Set(unmappedStyles)].join(', ')}. If any of these are really headings, their [[Section]] markers are missing.`);
  const { body, sections } = docxHtmlToText(result.value, warnings);
  return { body, units: sections, unitName: 'sections', extractor: `mammoth@${pkgVersion('mammoth')}` };
}

// ---------- main ----------
async function main() {
  const feature = process.argv[2];
  if (!feature || !/^[A-Za-z0-9_-]+$/.test(feature)) fail('Usage: node scripts/extract-docs.mjs <feature>');
  const inDir = path.resolve('inputs', feature);
  const outDir = path.resolve('work', feature, 'sources');
  let files;
  try { files = await readdir(inDir); } catch { fail(`Folder not found: inputs/${feature}`); }
  files = files.filter((f) => SUPPORTED[path.extname(f).toLowerCase()]);
  if (!files.length) { console.log(`No PDF/DOCX files in inputs/${feature} (nothing to extract).`); return; }
  await mkdir(outDir, { recursive: true });
  for (const name of files) {
    const type = SUPPORTED[path.extname(name).toLowerCase()];
    const buf = await readFile(path.join(inDir, name));
    if (!buf.subarray(0, MAGIC[type].length).equals(MAGIC[type])) fail(`${name}: not a valid ${type.toUpperCase()} file`);
    const warnings = [];
    const r = type === 'pdf' ? await extractPdf(buf, warnings) : await extractDocx(buf, warnings);
    const header = `---\nsource: inputs/${feature}/${name}\n${r.unitName}: ${r.units}\n---\n\n`;
    await writeFile(path.join(outDir, `${name}.md`), header + r.body + '\n');
    console.log(`OK   work/${feature}/sources/${name}.md (${r.units} ${r.unitName})`);
    for (const w of warnings) console.log(`WARN ${name}: ${w}`);
  }
}

main().catch((e) => fail(e?.stack ?? String(e)));
