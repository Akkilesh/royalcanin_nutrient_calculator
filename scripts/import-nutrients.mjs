// Reads the client workbook ("Reference table" tab) and writes src/data/sheet.generated.ts.
// Usage: npm run nutrients [-- path/to/workbook.xlsx]
//        (default: data/Commonly Fed Ingredients and Nutrients.xlsx)
//
// The "Reference table" tab gives, per 100 g DM and in ONE unit per row (the unit in the row label):
//   - the AAFCO minimum for Puppy / Dog / Kitten / Cat (columns D–G)
//   - every ingredient's value (columns H onwards)
// So requirement and ingredient values are already in the same unit: no unit conversion is needed.
//
// Which rows count (from the sheet's colour legend):
//   - orange rows = "An additional nutrient please ignore it"   → SKIP below
//   - green rows  = "Required for Cat/Kitten only"              → the dog columns say "Not Req." / "See …"
//   - a minimum that is text ("Not Req.", "See Retinol", "N/A") → not counted for that pet
// No xlsx library needed: an .xlsx is a zip of XML files, read below with node:zlib.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = path.resolve(root, process.argv[2] ?? 'data/Commonly Fed Ingredients and Nutrients.xlsx');
const SHEET_NAME = 'Reference table';

/* ---------- minimal .xlsx reader ---------- */
function unzip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error(`${src} is not an .xlsx (zip) file`);
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    files[name] = () => (method === 0 ? raw : inflateRawSync(raw)).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const xml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const textOf = (s) => xml([...s.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));

function readSheet(file, sheetName) {
  const zip = unzip(readFileSync(file));
  const strings = zip['xl/sharedStrings.xml'] ? [...zip['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];
  const wb = zip['xl/workbook.xml']();
  const sheet = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((t) => xml(/name="([^"]*)"/.exec(t)[1]) === sheetName);
  if (!sheet) throw new Error(`No "${sheetName}" tab in ${file}`);
  const rid = /r:id="([^"]*)"/.exec(sheet)[1];
  const rels = zip['xl/_rels/workbook.xml.rels']();
  const target = new RegExp(`<Relationship[^>]*Id="${rid}"[^>]*>`).exec(rels)[0].match(/Target="([^"]*)"/)[1];
  const body = zip[target.startsWith('/') ? target.slice(1) : `xl/${target}`]();
  const rows = [];
  for (const [, rowXml] of body.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const [, attrs, inner] of rowXml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const col = /r="([A-Z]+)\d+"/.exec(attrs)[1].split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const t = /t="([^"]*)"/.exec(attrs)?.[1];
      const v = inner && /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
      row[col] = t === 's' ? strings[Number(v)] : t === 'inlineStr' ? textOf(inner ?? '') : t === 'str' || t === 'e' ? xml(v ?? '') : v === undefined || v === null ? undefined : Number(v);
    }
    rows.push(row);
  }
  return rows;
}

/* ---------- mapping ---------- */
// Ingredient columns → app ingredient ids. The app has ONE "Fish" tile; the sheet has three fish.
// Oil Sardine is the fish listed in both the dog and the cat recipe ranges ("Cooking Instruction" tab).
// To use another fish, change the key here to 'Rohu' or 'White Pomfret' and re-run.
const COLUMNS = {
  'Chicken Breast': 'chicken', 'White Boiled Rice': 'rice', 'Oil Sardine': 'fish', Pumpkin: 'pumpkin', Carrot: 'carrot',
  'Hen Egg': 'egg', Mutton: 'mutton', Lamb: 'lamb', 'Sweet Corn': 'corn', 'Green Pea': 'peas', Potato: 'potato', 'Bottle Gourd': 'gourd',
};
// Orange rows: "An additional nutrient please ignore it".
const SKIP = ['Crude Protein', 'Methionine + Cystine', 'Phenylalanine + Tyrosine', 'Crude Fat', 'Ca:P Ratio'];
// Row label (text before the unit bracket) → [app key, display name].
const ROWS = {
  Arginine: ['arg', 'Arginine'], Histidine: ['his', 'Histidine'], Isoleucine: ['ile', 'Isoleucine'], Leucine: ['leu', 'Leucine'],
  Lysine: ['lys', 'Lysine'], Methionine: ['met', 'Methionine'], Phenylalanine: ['phe', 'Phenylalanine'], Threonine: ['thr', 'Threonine'],
  Tryptophan: ['trp', 'Tryptophan'], Valine: ['val', 'Valine'], Taurine: ['taurine', 'Taurine'],
  'Linoleic Acid': ['linoleic', 'Linoleic acid'], 'Alpha-Linolenic Acid / ALA': ['ala', 'alpha-Linolenic acid'], 'EPA + DHA': ['epaDha', 'EPA + DHA'],
  'Arachidonic Acid / ARA': ['ara', 'Arachidonic acid'],
  Calcium: ['ca', 'Calcium'], Phosphorus: ['p', 'Phosphorus'], Potassium: ['k', 'Potassium'], Sodium: ['na', 'Sodium'], Chloride: ['cl', 'Chloride'],
  Magnesium: ['mg', 'Magnesium'], Iron: ['fe', 'Iron'], Copper: ['cu', 'Copper'], Manganese: ['mn', 'Manganese'], Zinc: ['zn', 'Zinc'],
  Iodine: ['iodine', 'Iodine'], Selenium: ['se', 'Selenium'],
  'Vitamin A Total': ['vitA', 'Vitamin A'], 'Preformed Vit A / Retinol': ['retinol', 'Vitamin A (retinol)'],
  'Vitamin D3 / Cholecalciferol': ['vitD', 'Vitamin D'], 'Vitamin E': ['vitE', 'Vitamin E'], 'Vitamin K': ['vitK', 'Vitamin K'],
  'Thiamine / B1': ['thiamin', 'Thiamine'], 'Riboflavin / B2': ['riboflavin', 'Riboflavin'], 'Pantothenic Acid / B5': ['pantothenic', 'Pantothenic acid'],
  'Niacin / B3': ['niacin', 'Niacin'], 'Pyridoxine / B6': ['pyridoxine', 'Pyridoxine'], 'Folic Acid / Folate': ['folate', 'Folic acid'],
  'Biotin / B7': ['biotin', 'Biotin'], 'Vitamin B12 / Cobalamin': ['b12', 'Vitamin B12'], Choline: ['choline', 'Choline'],
};
const PETS = { 'AAFCO Puppy': 'puppy', 'AAFCO Dog': 'dog', 'AAFCO Kitten': 'kitten', 'AAFCO Cat': 'cat' };

/* ---------- read ---------- */
const rows = readSheet(src, SHEET_NAME);
const headerIdx = rows.findIndex((r) => r?.some((c) => typeof c === 'string' && c.startsWith('Essential Nutrient')));
if (headerIdx < 0) throw new Error('No "Essential Nutrient" header row found');
const header = rows[headerIdx].map((h) => (typeof h === 'string' ? h.trim() : h));
const labelCol = header.findIndex((h) => typeof h === 'string' && h.startsWith('Essential Nutrient'));
const colOf = (name) => header.findIndex((h) => typeof h === 'string' && (h === name || h.startsWith(`${name} (`)));

const petCols = Object.entries(PETS).map(([h, pet]) => {
  const i = colOf(h);
  if (i < 0) throw new Error(`No "${h}" column`);
  return [pet, i];
});
const ingCols = Object.entries(COLUMNS).map(([h, id]) => {
  const i = colOf(h);
  if (i < 0) throw new Error(`No "${h}" ingredient column`);
  return [id, i];
});

const notes = [];
const nutrients = [];
const values = Object.fromEntries(ingCols.map(([id]) => [id, []]));
for (const r of rows.slice(headerIdx + 1)) {
  const full = typeof r?.[labelCol] === 'string' ? r[labelCol].trim() : '';
  if (!full) continue;
  if (full.startsWith('An additional') || full.startsWith('Required for') || /^\d+ Nutrients/.test(full)) continue; // legend
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(full);
  const name = m ? m[1].trim() : full;
  if (SKIP.includes(name)) continue;
  const def = ROWS[name];
  if (!def) throw new Error(`Unknown nutrient row "${full}" — add it to ROWS or SKIP in scripts/import-nutrients.mjs`);
  const [key, label] = def;
  const unit = m ? m[2].split(',').pop().trim() : '';
  if (!unit) throw new Error(`No unit in "${full}"`);

  const min = Object.fromEntries(petCols.map(([pet, i]) => [pet, typeof r[i] === 'number' ? r[i] : null]));
  nutrients.push(`  { key: '${key}', label: '${label}', unit: '${unit}', min: { ${petCols.map(([p]) => `${p}: ${min[p]}`).join(', ')} } },`);

  for (const [id, i] of ingCols) {
    let v = r[i];
    if (v === undefined || v === '' || v === 'N/A' || v === '#N/A') v = 0;
    else if (typeof v === 'string') {
      const n = parseFloat(v);
      if (Number.isNaN(n)) throw new Error(`Bad number "${v}" for ${full} / ${id}`);
      notes.push(`${full} / ${id}: "${v}" read as ${n}`);
      v = n;
    }
    values[id].push(`    ${key}: ${v},`);
  }
}
const seen = new Set(nutrients.map((n) => /key: '(\w+)'/.exec(n)[1]));
const missing = Object.values(ROWS).map(([k]) => k).filter((k) => !seen.has(k));
if (missing.length) throw new Error(`Sheet is missing rows: ${missing}`);

const rel = path.relative(root, src).replaceAll('\\', '/');
const out = `// GENERATED by scripts/import-nutrients.mjs from ${rel} ("${SHEET_NAME}" tab) — do not edit by hand.
// Re-run: npm run nutrients
// Everything is per 100 g DRY MATTER, in the row's unit. min null = "Not Req." / "See …" in the sheet → not counted.
${notes.map((n) => `// note: ${n}`).join('\n')}
import type { IngredientId, NutrientKey } from './ingredients';
import type { NutrientRow } from './requirements';

export const NUTRIENT_ROWS: NutrientRow[] = [
${nutrients.join('\n')}
];

export const SHEET: Record<IngredientId, Record<NutrientKey, number>> = {
${ingCols.map(([id]) => `  ${id}: {\n${values[id].join('\n')}\n  },`).join('\n')}
};
`;
writeFileSync(path.join(root, 'src/data/sheet.generated.ts'), out);
console.log(`Wrote src/data/sheet.generated.ts: ${ingCols.length} ingredients × ${nutrients.length} nutrients`);
for (const [pet] of petCols) console.log(`  ${pet}: ${nutrients.filter((n) => !new RegExp(`${pet}: null`).test(n)).length} counted`);
