import { INGREDIENT_BY_ID, type Amount, type IngredientId, type Values } from '../data/ingredients';
import type { PetType, Requirement } from '../data/requirements';
import { ingredientValue, toAafco, type BowlScore } from './score';

const STAGE: Record<PetType, string> = {
  puppy: 'AAFCO Dog — Growth & Reproduction',
  dog: 'AAFCO Dog — Adult Maintenance',
  kitten: 'AAFCO Cat — Growth & Reproduction',
  cat: 'AAFCO Cat — Adult Maintenance',
};

const num = (n: number) => (n === 0 ? '0' : Math.abs(n) >= 1000 ? n.toFixed(1) : String(+n.toPrecision(6)));
const show = (a: Amount | undefined) => (a ? `${a[0]} ${a[1]}` : 'N/A');
const has = (a: Amount | undefined) => a != null;

/** What the sheet gives for this row, and how it becomes one number in the AAFCO unit. */
function describe(v: Values, r: Requirement): string {
  const part = (label: string, a: Amount | undefined) => `${label} ${show(a)}${a ? ` (=${num(toAafco(a, r.unit))})` : ' (=0)'}`;
  if (r.key === 'metCys' && !has(v.metCys)) return `${part('Met', v.met)} + ${part('Cys', v.cys)}`;
  if (r.key === 'pheTyr' && !has(v.pheTyr)) return `${part('Phe', v.phe)} + ${part('Tyr', v.tyr)}`;
  if (r.key === 'epaDha' && (has(v.epa) || has(v.dha))) return `${part('EPA', v.epa)} + ${part('DHA', v.dha)}`;
  const a = v[r.key];
  return a ? `${show(a)}` : 'N/A (counts as 0)';
}

const CONVERSIONS = [
  'g per 100 g DM      → %      : same number',
  'mg per 100 g DM     → %      : ÷ 1000',
  'mg per 100 g DM     → mg/kg  : × 10',
  'µg per 100 g DM     → mg/kg  : ÷ 100',
  'IU per 100 g DM     → IU/kg  : × 10',
  'N/A (blank in sheet) → 0',
];

let lastLogged = '';

/** Prints the full calculation for a bowl to the browser console. */
export function logBowlCalculation(pet: PetType, ids: IngredientId[], score: BowlScore, guess: number) {
  const key = `${pet}|${ids.join('+')}|${guess}`;
  if (key === lastLogged) return; // React StrictMode runs effects twice in dev
  lastLogged = key;

  const ings = ids.map((id) => INGREDIENT_BY_ID[id]);
  const title = `Build A Bowl — ${pet.toUpperCase()} — ${ings.map((i) => i.name).join(' + ')} → ${score.met} / ${score.required} nutrients`;

  console.group(`%c${title}`, 'color:#ED001A;font-weight:bold;font-size:14px');
  console.log(
    `%cHow it is calculated`,
    'font-weight:bold',
    `\n• Pet: ${pet} → requirements from ${STAGE[pet]} (${score.required} nutrients)` +
      `\n• Ingredients: ${ings.map((i) => `${i.name} (100 g, dry-matter basis)`).join(' + ')}` +
      `\n• For each nutrient: convert each ingredient's sheet value to the AAFCO unit, then` +
      `\n      bowl value = ${ings.map((i) => i.name).join(' + ')}` +
      `\n      has it ✅ if bowl value ≥ minimum  AND  (no maximum OR bowl value ≤ maximum)` +
      `\n• Unit conversions:\n      ${CONVERSIONS.join('\n      ')}`,
  );

  const rows = score.details.map((d, i) => {
    const row: Record<string, string | number> = { '#': i + 1, Nutrient: d.label, 'AAFCO unit': d.unit };
    const sumParts: string[] = [];
    for (const ing of ings) {
      const v = ingredientValue(ing.values, d);
      row[`${ing.name} (sheet)`] = describe(ing.values, d);
      row[`${ing.name} → ${d.unit}`] = num(v);
      sumParts.push(num(v));
    }
    row['Bowl = sum'] = `${sumParts.join(' + ')} = ${num(d.value)}`;
    row.Min = d.min;
    row.Max = d.max ?? '—';
    row.Result = d.met ? '✅ YES' : '❌ NO';
    row.Why = d.met
      ? `${num(d.value)} ≥ ${d.min}${d.max !== undefined ? ` and ≤ ${d.max}` : ''}`
      : d.value < d.min
        ? `${num(d.value)} < min ${d.min}`
        : `${num(d.value)} > max ${d.max}`;
    return row;
  });
  console.table(rows);

  const passed = score.details.filter((d) => d.met).map((d) => d.label);
  const failed = score.details.filter((d) => !d.met).map((d) => d.label);
  console.log(`%c✅ Has (${passed.length}):`, 'color:green;font-weight:bold', passed.join(', '));
  console.log(`%c❌ Missing (${failed.length}):`, 'color:#ED001A;font-weight:bold', failed.join(', '));
  console.log(
    `%cResult screen: You guessed ${guess} · Your pet's bowl has ${score.met} · Your ${pet} needs ${score.required}`,
    'font-weight:bold',
  );
  console.groupEnd();
}
