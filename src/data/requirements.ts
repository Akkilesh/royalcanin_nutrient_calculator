/**
 * AAFCO Dog & Cat Food Nutrient Profiles (dry-matter basis, 4000 kcal ME/kg).
 * Transcribed from the tables supplied with the brief.
 *  - Puppy  = Dog "Growth & Reproduction"     Dog    = Dog "Adult Maintenance"
 *  - Kitten = Cat "Growth & Reproduction"     Cat    = Cat "Adult Maintenance"
 * `null` minimum = ND (not determined) → the nutrient is not counted for that life stage.
 * Ca:P ratios are not counted. Every pet counts each nutrient once: the combined rows Methionine-cystine,
 * Phenylalanine-tyrosine and EPA + DHA are not counted as nutrients of their own (they would count
 * Methionine, Phenylalanine and the fatty acids twice).
 * Cat & Kitten use the client's 41-nutrient list: each nutrient counted once (Copper and Taurine use the
 * extruded minimum), and the combined rows Methionine-cystine, Phenylalanine-tyrosine and EPA + DHA are
 * not counted as nutrients of their own. Alpha-linolenic acid is ND for adult cats in AAFCO; the kitten
 * minimum is used so the adult Cat list is the same 41.
 */
import type { NutrientKey } from './ingredients';

export type PetType = 'puppy' | 'dog' | 'kitten' | 'cat';
export type Unit = '%' | 'mg/kg' | 'IU/kg';

export interface Requirement {
  key: NutrientKey;
  label: string;
  unit: Unit;
  min: number;
  max?: number;
}

type Row = [key: NutrientKey, label: string, unit: Unit, growthMin: number | null, adultMin: number | null, growthMax?: number, adultMax?: number];

const DOG: Row[] = [
  ['protein', 'Crude Protein', '%', 22.5, 18.0],
  ['arg', 'Arginine', '%', 1.0, 0.51],
  ['his', 'Histidine', '%', 0.44, 0.19],
  ['ile', 'Isoleucine', '%', 0.71, 0.38],
  ['leu', 'Leucine', '%', 1.29, 0.68],
  ['lys', 'Lysine', '%', 0.9, 0.63],
  ['met', 'Methionine', '%', 0.35, 0.33],
  ['phe', 'Phenylalanine', '%', 0.83, 0.45],
  ['thr', 'Threonine', '%', 1.04, 0.48],
  ['trp', 'Tryptophan', '%', 0.2, 0.16],
  ['val', 'Valine', '%', 0.68, 0.49],
  ['fat', 'Crude Fat', '%', 8.5, 5.5],
  ['linoleic', 'Linoleic acid', '%', 1.3, 1.1],
  ['ala', 'alpha-Linolenic acid', '%', 0.08, null],
  ['ca', 'Calcium', '%', 1.2, 0.5, 1.8, 2.5],
  ['p', 'Phosphorus', '%', 1.0, 0.4, 1.6, 1.6],
  ['k', 'Potassium', '%', 0.6, 0.6],
  ['na', 'Sodium', '%', 0.3, 0.08],
  ['cl', 'Chloride', '%', 0.45, 0.12],
  ['mg', 'Magnesium', '%', 0.06, 0.06],
  ['fe', 'Iron', 'mg/kg', 88, 40],
  ['cu', 'Copper', 'mg/kg', 12.4, 7.3],
  ['mn', 'Manganese', 'mg/kg', 7.2, 5.0],
  ['zn', 'Zinc', 'mg/kg', 100, 80],
  ['iodine', 'Iodine', 'mg/kg', 1.0, 1.0, 11, 11],
  ['se', 'Selenium', 'mg/kg', 0.35, 0.35, 2, 2],
  ['vitA', 'Vitamin A', 'IU/kg', 5000, 5000, 250000, 250000],
  ['vitD', 'Vitamin D', 'IU/kg', 500, 500, 3000, 3000],
  ['vitE', 'Vitamin E', 'IU/kg', 50, 50],
  ['thiamin', 'Thiamine', 'mg/kg', 2.25, 2.25],
  ['riboflavin', 'Riboflavin', 'mg/kg', 5.2, 5.2],
  ['pantothenic', 'Pantothenic acid', 'mg/kg', 12, 12],
  ['niacin', 'Niacin', 'mg/kg', 13.6, 13.6],
  ['pyridoxine', 'Pyridoxine', 'mg/kg', 1.5, 1.5],
  ['folate', 'Folic acid', 'mg/kg', 0.216, 0.216],
  ['b12', 'Vitamin B12', 'mg/kg', 0.028, 0.028],
  ['choline', 'Choline', 'mg/kg', 1360, 1360],
];

const CAT: Row[] = [
  ['protein', 'Crude Protein', '%', 30.0, 26.0],
  ['arg', 'Arginine', '%', 1.24, 1.04],
  ['his', 'Histidine', '%', 0.33, 0.31],
  ['ile', 'Isoleucine', '%', 0.56, 0.52],
  ['leu', 'Leucine', '%', 1.28, 1.24],
  ['lys', 'Lysine', '%', 1.2, 0.83],
  ['met', 'Methionine', '%', 0.62, 0.2, 1.5, 1.5],
  ['phe', 'Phenylalanine', '%', 0.52, 0.42],
  ['thr', 'Threonine', '%', 0.73, 0.73],
  ['trp', 'Tryptophan', '%', 0.25, 0.16, 1.7, 1.7],
  ['val', 'Valine', '%', 0.64, 0.62],
  ['fat', 'Crude Fat', '%', 9.0, 9.0],
  ['linoleic', 'Linoleic acid', '%', 0.6, 0.6],
  ['ala', 'alpha-Linolenic acid', '%', 0.02, 0.02], // adult is ND in AAFCO: kitten minimum used so Cat also counts 41
  ['ara', 'Arachidonic acid', '%', 0.02, 0.02],
  ['ca', 'Calcium', '%', 1.0, 0.6],
  ['p', 'Phosphorus', '%', 0.8, 0.5],
  ['k', 'Potassium', '%', 0.6, 0.6],
  ['na', 'Sodium', '%', 0.2, 0.2],
  ['cl', 'Chloride', '%', 0.3, 0.3],
  ['mg', 'Magnesium', '%', 0.08, 0.04],
  ['fe', 'Iron', 'mg/kg', 80, 80],
  ['cu', 'Copper', 'mg/kg', 15, 5], // extruded minimum (canned 8.4 / 5 not used)
  ['mn', 'Manganese', 'mg/kg', 7.6, 7.6],
  ['zn', 'Zinc', 'mg/kg', 75, 75],
  ['iodine', 'Iodine', 'mg/kg', 1.8, 0.6],
  ['se', 'Selenium', 'mg/kg', 0.3, 0.3],
  ['vitA', 'Vitamin A', 'IU/kg', 6668, 3332, 333300, 333300],
  ['vitD', 'Vitamin D', 'IU/kg', 280, 280, 30080, 30080],
  ['vitE', 'Vitamin E', 'IU/kg', 40, 40],
  ['vitK', 'Vitamin K', 'mg/kg', 0.1, 0.1],
  ['thiamin', 'Thiamine', 'mg/kg', 5.6, 5.6],
  ['riboflavin', 'Riboflavin', 'mg/kg', 4.0, 4.0],
  ['pantothenic', 'Pantothenic acid', 'mg/kg', 5.75, 5.75],
  ['niacin', 'Niacin', 'mg/kg', 60, 60],
  ['pyridoxine', 'Pyridoxine', 'mg/kg', 4.0, 4.0],
  ['folate', 'Folic acid', 'mg/kg', 0.8, 0.8],
  ['biotin', 'Biotin', 'mg/kg', 0.07, 0.07],
  ['b12', 'Vitamin B12', 'mg/kg', 0.02, 0.02],
  ['choline', 'Choline', 'mg/kg', 2400, 2400],
  ['taurine', 'Taurine', '%', 0.1, 0.1], // extruded minimum (canned 0.2 not used)
];

function build(rows: Row[], stage: 'growth' | 'adult'): Requirement[] {
  return rows.flatMap(([key, label, unit, gMin, aMin, gMax, aMax]) => {
    const min = stage === 'growth' ? gMin : aMin;
    if (min === null) return [];
    const max = stage === 'growth' ? gMax : aMax;
    return [{ key, label, unit, min, ...(max !== undefined ? { max } : {}) }];
  });
}

export const REQUIREMENTS: Record<PetType, Requirement[]> = {
  puppy: build(DOG, 'growth'), // 37 nutrients
  dog: build(DOG, 'adult'), // 36 nutrients
  kitten: build(CAT, 'growth'), // 41 nutrients
  cat: build(CAT, 'adult'), // 41 nutrients
};
