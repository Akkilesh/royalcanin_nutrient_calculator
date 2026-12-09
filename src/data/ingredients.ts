/**
 * Ingredient nutrient values, per 100 g of the ingredient on a DRY-MATTER basis.
 * Each value carries its unit; src/lib/score.ts converts it to the AAFCO unit:
 *   per 100 g DM:  g → %  (×1)    mg → %  (÷1000)   µg → mg/kg (÷100)
 *                  mg → mg/kg (×10)   IU → IU/kg (×10)
 *   already AAFCO: '%', 'mg/kg', 'IU/kg' are used as-is.
 * `null` = #N/A in the sheet → treated as 0 (the ingredient adds nothing for that nutrient).
 *
 * Bowl scoring: bowl value = ingredient 1 + ingredient 2 → has the nutrient when
 * bowl value >= AAFCO minimum (and <= maximum, if any).
 *
 * SOURCE: data/nutrient-sheet.html (client sheet) → npm run nutrients → src/data/sheet.generated.ts.
 * Unit corrections applied by the importer are marked there with  // sheet says "<label>".
 */

import { SHEET } from './sheet.generated';

export type Unit = 'g' | 'mg' | 'µg' | 'IU' | '%' | 'mg/kg' | 'IU/kg';
export type Amount = readonly [value: number, unit: Unit] | null;

/** Nutrients that appear in the AAFCO tables. */
export type NutrientKey =
  | 'protein' | 'arg' | 'his' | 'ile' | 'leu' | 'lys' | 'met' | 'metCys' | 'phe' | 'pheTyr' | 'thr' | 'trp' | 'val'
  | 'fat' | 'linoleic' | 'ala' | 'ara' | 'epaDha'
  | 'ca' | 'p' | 'k' | 'na' | 'cl' | 'mg'
  | 'fe' | 'cu' | 'mn' | 'zn' | 'iodine' | 'se'
  | 'vitA' | 'vitD' | 'vitE'
  | 'vitK' | 'thiamin' | 'riboflavin' | 'pantothenic' | 'niacin' | 'pyridoxine' | 'folate' | 'biotin' | 'b12' | 'choline'
  | 'taurine';

/** Extra sheet rows used to build combined AAFCO rows (Met+Cys, Phe+Tyr, EPA+DHA). */
export type ComponentKey = 'cys' | 'tyr' | 'epa' | 'dha';

export type Values = Partial<Record<NutrientKey | ComponentKey, Amount>>;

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
