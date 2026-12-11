import { INGREDIENT_BY_ID, PORTION_G, type IngredientId } from '../data/ingredients';
import type { PetType } from '../data/requirements';
import { ingredientValue, type BowlScore } from './score';

const STAGE: Record<PetType, string> = {
  puppy: 'AAFCO Puppy (Dog — Growth)',
  dog: 'AAFCO Dog (Adult)',
  kitten: 'AAFCO Kitten (Cat — Growth)',
  cat: 'AAFCO Cat (Adult)',
};

const num = (n: number) => (n === 0 ? '0' : Math.abs(n) >= 1000 ? n.toFixed(1) : String(+n.toPrecision(6)));

let lastLogged = '';

/** Prints the full calculation for a bowl to the browser console. */
export function logBowlCalculation(pet: PetType, ids: IngredientId[], score: BowlScore, guess: number) {
  const key = `${pet}|${ids.join('+')}|${guess}`;
  if (key === lastLogged) return; // React StrictMode runs effects twice in dev
  lastLogged = key;

  const ings = ids.map((id) => INGREDIENT_BY_ID[id]);
  const factor = PORTION_G / 100;
  const title = `Build A Bowl — ${pet.toUpperCase()} — ${ings.map((i) => i.name).join(' + ')} → ${score.met} / ${score.required} nutrients`;

  console.group(`%c${title}`, 'color:#ED001A;font-weight:bold;font-size:14px');
  console.log(
    `%cHow it is calculated`,
    'font-weight:bold',
    `\n• Pet: ${pet} → minimums from ${STAGE[pet]} (${score.required} nutrients, per 100 g dry matter)` +
      `\n• Ingredients: ${ings.map((i) => `${i.name} (${PORTION_G} g)`).join(' + ')} = ${PORTION_G * ings.length} g bowl` +
      `\n• Sheet values are per 100 g DM of each ingredient, in the same unit as the minimum. For each nutrient:` +
      `\n      bowl value = ${ings.map((i) => `${i.name} × ${factor}`).join(' + ')}` +
      `\n      has it ✅ if bowl value ≥ minimum`,
  );

  const rows = score.details.map((d, i) => {
    const row: Record<string, string | number> = { '#': i + 1, Nutrient: d.label, Unit: d.unit };
    const sumParts: string[] = [];
    for (const ing of ings) {
      const v = ingredientValue(ing.values, d);
      row[`${ing.name} /100 g`] = num(ing.values[d.key] ?? 0);
      row[`${ing.name} × ${factor}`] = num(v);
      sumParts.push(num(v));
    }
    row['Bowl = sum'] = `${sumParts.join(' + ')} = ${num(d.value)}`;
    row.Min = d.min;
    row.Result = d.met ? '✅ YES' : '❌ NO';
    row.Why = d.met ? `${num(d.value)} ≥ ${d.min}` : `${num(d.value)} < min ${d.min}`;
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
