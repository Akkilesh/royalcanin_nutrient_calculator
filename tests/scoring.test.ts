// Regression tests for the nutrient data and scoring. Run: npm test
// Expected numbers below were cross-checked against an independent read of the client workbook
// (all 66 ingredient pairs × 4 pets × every nutrient). If the client sends a new sheet, re-run
// `npm run nutrients`, then update the expected counts / scores here after checking them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INGREDIENTS, INGREDIENT_BY_ID, PORTION_G, type IngredientId } from '../src/data/ingredients';
import { REQUIREMENTS, type PetType } from '../src/data/requirements';
import { scoreBowl } from '../src/lib/score';
import { INITIAL, reducer, type GameState } from '../src/state';
import { capitalizeWords } from '../src/lib/text';

const PETS: PetType[] = ['puppy', 'dog', 'kitten', 'cat'];
const ids = INGREDIENTS.map((i) => i.id);

test('nutrient counts per pet (from the Reference table)', () => {
  assert.deepEqual(Object.fromEntries(PETS.map((p) => [p, REQUIREMENTS[p].length])), { puppy: 36, dog: 34, kitten: 40, cat: 38 });
});

test('each pet counts every nutrient once, with a positive minimum', () => {
  for (const p of PETS) {
    const keys = REQUIREMENTS[p].map((r) => r.key);
    assert.equal(new Set(keys).size, keys.length, `${p} has a duplicate nutrient`);
    for (const r of REQUIREMENTS[p]) assert.ok(Number.isFinite(r.min) && r.min > 0, `${p} ${r.key} min ${r.min}`);
  }
});

test('cat-only and dog-only nutrients', () => {
  const has = (p: PetType, k: string) => REQUIREMENTS[p].some((r) => r.key === k);
  for (const k of ['taurine', 'ara', 'retinol', 'vitK', 'biotin']) {
    assert.ok(has('kitten', k) && has('cat', k), `${k} missing for cats`);
    assert.ok(!has('puppy', k) && !has('dog', k), `${k} should not count for dogs`);
  }
  assert.ok(has('puppy', 'vitA') && !has('kitten', 'vitA'), 'dogs use total vitamin A, cats use retinol');
  for (const k of ['ala', 'epaDha']) assert.ok(has('puppy', k) && has('kitten', k) && !has('dog', k) && !has('cat', k), `${k}: growth only`);
});

test('12 ingredients, every value a finite non-negative number', () => {
  assert.equal(INGREDIENTS.length, 12);
  assert.equal(new Set(ids).size, 12);
  const keys = new Set(PETS.flatMap((p) => REQUIREMENTS[p].map((r) => r.key)));
  for (const ing of INGREDIENTS) for (const k of keys) {
    const v = ing.values[k];
    assert.ok(typeof v === 'number' && Number.isFinite(v) && v >= 0, `${ing.id}.${k} = ${v}`);
  }
});

test('portion is 50 g per ingredient', () => assert.equal(PORTION_G, 50));

test('worked examples: puppy calcium, dog arginine (Fish + Rice)', () => {
  assert.equal(INGREDIENT_BY_ID.fish.values.ca, 1487.5, 'Fish tile = Oil Sardine');
  const ca = scoreBowl('puppy', ['fish', 'rice']).details.find((d) => d.key === 'ca')!;
  assert.ok(Math.abs(ca.value - 748.75) < 1e-9 && ca.min === 1200 && !ca.met);
  const arg = scoreBowl('dog', ['fish', 'rice']).details.find((d) => d.key === 'arg')!;
  assert.ok(Math.abs(arg.value - 2661.35) < 1e-9 && arg.min === 510 && arg.met);
});

test('known bowl scores', () => {
  const cases: [PetType, IngredientId, IngredientId, number][] = [
    ['puppy', 'rice', 'fish', 22], ['puppy', 'egg', 'mutton', 28], ['puppy', 'potato', 'peas', 10],
    ['dog', 'mutton', 'lamb', 25], ['dog', 'carrot', 'potato', 13], ['dog', 'fish', 'gourd', 26],
    ['kitten', 'egg', 'gourd', 28], ['kitten', 'pumpkin', 'potato', 9], ['kitten', 'chicken', 'egg', 28],
    ['cat', 'egg', 'lamb', 29], ['cat', 'rice', 'pumpkin', 8], ['cat', 'peas', 'chicken', 22],
  ];
  for (const [p, a, b, met] of cases) assert.equal(scoreBowl(p, [a, b]).met, met, `${p} ${a}+${b}`);
});

test('every pair: order does not matter, score within range, bowl value = (a + b) × 0.5', () => {
  for (const p of PETS) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const s = scoreBowl(p, [ids[i], ids[j]]);
    assert.equal(s.met, scoreBowl(p, [ids[j], ids[i]]).met);
    assert.ok(s.met >= 0 && s.met <= s.required);
    for (const d of s.details) {
      const exp = (INGREDIENT_BY_ID[ids[i]].values[d.key] + INGREDIENT_BY_ID[ids[j]].values[d.key]) * 0.5;
      assert.ok(Math.abs(d.value - exp) < 1e-9);
      assert.equal(d.met, d.value >= d.min);
    }
  }
});

test('ingredient picking: max 2, third pick swaps the oldest, tap again unpicks, reset', () => {
  let s: GameState = { ...INITIAL, step: 4 };
  s = reducer(s, { type: 'toggleIngredient', id: 'rice' });
  s = reducer(s, { type: 'toggleIngredient', id: 'fish' });
  assert.deepEqual(s.ingredients, ['rice', 'fish']);
  s = reducer(s, { type: 'toggleIngredient', id: 'egg' });
  assert.deepEqual(s.ingredients, ['fish', 'egg']);
  s = reducer(s, { type: 'toggleIngredient', id: 'egg' });
  assert.deepEqual(s.ingredients, ['fish']);
  assert.equal(reducer(s, { type: 'reset' }), INITIAL);
});

test('pet name: first letter of each word capitalised as typed', () => {
  const cases: [string, string][] = [
    ['bruno tino', 'Bruno Tino'], ['mashvilla', 'Mashvilla'], ['b', 'B'], ['bruno ', 'Bruno '], ['', ''],
    ['mary-jane', 'Mary-Jane'], ['McDonald', 'McDonald'], ['DJ rex', 'DJ Rex'], ['dr. paws', 'Dr. Paws'],
    ["d'artagnan", "D'artagnan"], ['zoë ñandú', 'Zoë Ñandú'], ['मोती', 'मोती'], ['  max  ', '  Max  '],
  ];
  for (const [input, out] of cases) {
    assert.equal(capitalizeWords(input), out, input);
    assert.equal(capitalizeWords(input).length, input.length, `length kept for "${input}"`);
  }
});
