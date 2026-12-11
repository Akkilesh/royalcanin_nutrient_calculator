/**
 * AAFCO minimums per pet, per 100 g DRY MATTER, from the client's Reference table
 * (data/Commonly Fed Ingredients and Nutrients.xlsx → npm run nutrients → sheet.generated.ts).
 *  - Puppy  = AAFCO Dog Growth      Dog = AAFCO Dog Adult
 *  - Kitten = AAFCO Cat Growth      Cat = AAFCO Cat Adult
 * A nutrient is counted for a pet only when the sheet gives that pet a number. "Not Req." (e.g. Taurine for dogs,
 * ALA / EPA+DHA for adults) and "See Retinol" / "See Total A" (Vitamin A: total RAE for dogs, retinol for cats)
 * are not counted. Rows the sheet marks "ignore" (Crude Protein, Crude Fat, Met+Cys, Phe+Tyr, Ca:P) are not imported.
 * The sheet gives minimums only, so there are no maximums.
 */
import type { NutrientKey } from './ingredients';
import { NUTRIENT_ROWS } from './sheet.generated';

export type PetType = 'puppy' | 'dog' | 'kitten' | 'cat';
/** Unit per 100 g DM, as labelled in the sheet. */
export type Unit = string;

export interface NutrientRow {
  key: NutrientKey;
  label: string;
  unit: Unit;
  min: Record<PetType, number | null>;
}

export interface Requirement {
  key: NutrientKey;
  label: string;
  unit: Unit;
  min: number;
}

const build = (pet: PetType): Requirement[] =>
  NUTRIENT_ROWS.flatMap(({ key, label, unit, min }) => (min[pet] === null ? [] : [{ key, label, unit, min: min[pet] }]));

export const REQUIREMENTS: Record<PetType, Requirement[]> = {
  puppy: build('puppy'),
  dog: build('dog'),
  kitten: build('kitten'),
  cat: build('cat'),
};
