/**
 * Ingredient nutrient values, per 100 g of the ingredient on a DRY-MATTER basis, in the same unit as
 * the AAFCO minimum of that nutrient (g / mg / µg per 100 g DM, as labelled in the client sheet).
 *
 * Bowl scoring: the bowl is 2 ingredients × PORTION_G (50 g) = 100 g, so for each nutrient
 *   bowl value = (ingredient 1 + ingredient 2) × 50 / 100      (per 100 g DM, same unit as the minimum)
 *   has it     = bowl value >= AAFCO minimum
 *
 * SOURCE: data/Commonly Fed Ingredients and Nutrients.xlsx ("Reference table" tab)
 *         → npm run nutrients → src/data/sheet.generated.ts.
 */

import { SHEET } from './sheet.generated';

/** Grams of each picked ingredient in the bowl (the sheet values are per 100 g). */
export const PORTION_G = 50;

/** Nutrients in the client's Reference table (rows marked "ignore" are left out). */
export type NutrientKey =
  | 'arg' | 'his' | 'ile' | 'leu' | 'lys' | 'met' | 'phe' | 'thr' | 'trp' | 'val' | 'taurine'
  | 'linoleic' | 'ala' | 'epaDha' | 'ara'
  | 'ca' | 'p' | 'k' | 'na' | 'cl' | 'mg'
  | 'fe' | 'cu' | 'mn' | 'zn' | 'iodine' | 'se'
  | 'vitA' | 'retinol' | 'vitD' | 'vitE' | 'vitK'
  | 'thiamin' | 'riboflavin' | 'pantothenic' | 'niacin' | 'pyridoxine' | 'folate' | 'biotin' | 'b12' | 'choline';

export type Values = Record<NutrientKey, number>;

export type IngredientId =
  | 'rice' | 'fish' | 'pumpkin' | 'carrot' | 'egg' | 'mutton'
  | 'lamb' | 'corn' | 'potato' | 'peas' | 'gourd' | 'chicken';

export interface Ingredient {
  id: IngredientId;
  name: string;
  /** Icon circle centre on the Screen 4 artwork (1449×2576 reference px). */
  icon: { x: number; y: number };
  /** true = the tile is not in the artwork and is drawn by the app (Chicken, in the empty 12th slot). */
  drawnTile?: boolean;
  values: Values;
}

const V = SHEET;

/** The 12 ingredients on Screen 4, in grid order. */
export const INGREDIENTS: Ingredient[] = [
  { id: 'rice', name: 'Rice', icon: { x: 243, y: 886 }, values: V.rice },
  { id: 'fish', name: 'Fish', icon: { x: 550, y: 886 }, values: V.fish },
  { id: 'pumpkin', name: 'Pumpkin', icon: { x: 853, y: 886 }, values: V.pumpkin },
  { id: 'carrot', name: 'Carrot', icon: { x: 1155, y: 886 }, values: V.carrot },
  { id: 'egg', name: 'Hen Egg', icon: { x: 243, y: 1358 }, values: V.egg },
  { id: 'mutton', name: 'Mutton', icon: { x: 550, y: 1358 }, values: V.mutton },
  { id: 'lamb', name: 'Lamb', icon: { x: 853, y: 1358 }, values: V.lamb },
  { id: 'corn', name: 'Sweet Corn', icon: { x: 1155, y: 1358 }, values: V.corn },
  { id: 'potato', name: 'Potato', icon: { x: 243, y: 1830 }, values: V.potato },
  { id: 'peas', name: 'Green Peas', icon: { x: 550, y: 1830 }, values: V.peas },
  { id: 'gourd', name: 'Bottle Gourd', icon: { x: 853, y: 1830 }, values: V.gourd },
  { id: 'chicken', name: 'Chicken', icon: { x: 1155, y: 1830 }, values: V.chicken, drawnTile: true },
];

export const INGREDIENT_BY_ID = Object.fromEntries(
  INGREDIENTS.map((i) => [i.id, i]),
) as Record<IngredientId, Ingredient>;
