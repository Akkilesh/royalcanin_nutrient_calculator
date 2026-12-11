import { INGREDIENT_BY_ID, PORTION_G, type IngredientId, type Values } from '../data/ingredients';
import { REQUIREMENTS, type PetType, type Requirement } from '../data/requirements';

/**
 * One ingredient's contribution to the bowl for a nutrient, per 100 g DM of bowl, in the requirement's unit.
 * The sheet value is per 100 g of ingredient; the bowl holds PORTION_G (50 g) of it.
 */
export function ingredientValue(values: Values, r: Requirement): number {
  return (values[r.key] ?? 0) * (PORTION_G / 100);
}

export interface NutrientResult extends Requirement {
  /** Sum of the ingredients' contributions, per 100 g DM of bowl. */
  value: number;
  met: boolean;
}

export interface BowlScore {
  required: number;
  met: number;
  details: NutrientResult[];
}

/** Fixed "out of" total shown to players: 37 for dogs/puppies, 41 for cats/kittens. */
export const REQUIRED_TOTAL: Record<PetType, number> = { puppy: 37, dog: 37, kitten: 41, cat: 41 };

/**
 * For every AAFCO row of the pet's life stage:
 *   bowl value   = Σ ingredient value × 50/100   (2 × 50 g = a 100 g bowl, so the units match the minimum)
 *   has nutrient = bowl value >= minimum
 */
export function scoreBowl(pet: PetType, ids: IngredientId[]): BowlScore {
  const details = REQUIREMENTS[pet].map((r) => {
    const value = ids.reduce((sum, id) => sum + ingredientValue(INGREDIENT_BY_ID[id].values, r), 0);
    return { ...r, value, met: value >= r.min };
  });
  return { required: REQUIRED_TOTAL[pet], met: details.filter((d) => d.met).length, details };
}
