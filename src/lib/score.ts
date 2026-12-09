import { INGREDIENT_BY_ID, type Amount, type IngredientId, type Values } from '../data/ingredients';
import { REQUIREMENTS, type PetType, type Requirement, type Unit as AafcoUnit } from '../data/requirements';

/**
 * Convert one sheet amount (per 100 g DM) into the AAFCO unit.
 * g per 100 g is already a percentage; mg/kg = mg per 100 g × 10; IU/kg = IU per 100 g × 10.
 */
export function toAafco(amount: Amount, target: AafcoUnit): number {
  if (!amount) return 0; // #N/A → contributes nothing
  const [v, unit] = amount;
  if (unit === target) return v;
  if (target === '%') {
    if (unit === 'g') return v;
    if (unit === 'mg') return v / 1000;
    if (unit === 'µg') return v / 1_000_000;
  }
  if (target === 'mg/kg') {
    if (unit === 'g') return v * 10_000;
    if (unit === 'mg') return v * 10;
    if (unit === 'µg') return v / 100;
  }
  if (target === 'IU/kg' && unit === 'IU') return v * 10;
  throw new Error(`Cannot convert ${unit} to ${target}`);
}

const has = (a: Amount | undefined): a is NonNullable<Amount> => a != null;

/** One ingredient's value for an AAFCO row, in that row's unit. */
export function ingredientValue(values: Values, r: Requirement): number {
  const conv = (a: Amount | undefined) => toAafco(a ?? null, r.unit);
  switch (r.key) {
    case 'metCys': // use the combined row; otherwise Methionine + Cystine
      return has(values.metCys) ? conv(values.metCys) : conv(values.met) + conv(values.cys);
    case 'pheTyr': // use the combined row; otherwise Phenylalanine + Tyrosine (tyrosine not in sheet → Phe only)
      return has(values.pheTyr) ? conv(values.pheTyr) : conv(values.phe) + conv(values.tyr);
    case 'epaDha': // EPA + DHA rows when the sheet has them; otherwise the combined row
      return has(values.epa) || has(values.dha) ? conv(values.epa) + conv(values.dha) : conv(values.epaDha);
    default:
      return conv(values[r.key]);
  }
}

export interface NutrientResult extends Requirement {
  /** Ingredient 1 value + ingredient 2 value, in the AAFCO unit. */
  value: number;
  met: boolean;
}

export interface BowlScore {
  required: number;
  met: number;
  details: NutrientResult[];
}

/**
 * For every AAFCO row of the pet's life stage:
 *   bowl value   = sum of the selected ingredients' values (converted to the AAFCO unit)
 *   has nutrient = bowl value >= minimum AND (no maximum OR bowl value <= maximum)
 */
export function scoreBowl(pet: PetType, ids: IngredientId[]): BowlScore {
  const details = REQUIREMENTS[pet].map((r) => {
    const value = ids.reduce((sum, id) => sum + ingredientValue(INGREDIENT_BY_ID[id].values, r), 0);
    const met = value >= r.min && (r.max === undefined || value <= r.max);
    return { ...r, value, met };
  });
  return { required: details.length, met: details.filter((d) => d.met).length, details };
}
