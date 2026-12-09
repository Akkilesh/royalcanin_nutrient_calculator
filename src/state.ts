import type { IngredientId } from './data/ingredients';
import type { PetType } from './data/requirements';

export type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface GameState {
  step: Step;
  name: string;
  pet: PetType | null;
  breed: string;
  ingredients: IngredientId[];
  guess: number;
}

export const INITIAL: GameState = { step: 1, name: '', pet: null, breed: '', ingredients: [], guess: 20 };

export type Action =
  | { type: 'go'; step: Step }
  | { type: 'set'; patch: Partial<GameState> }
  | { type: 'toggleIngredient'; id: IngredientId }
  | { type: 'reset' };

export function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'go':
      return { ...s, step: a.step };
    case 'set':
      return { ...s, ...a.patch };
    case 'toggleIngredient': {
      if (s.ingredients.includes(a.id)) return { ...s, ingredients: s.ingredients.filter((i) => i !== a.id) };
      // Max two: picking a third swaps out the oldest pick.
      const next = [...s.ingredients, a.id];
      return { ...s, ingredients: next.slice(-2) };
    }
    case 'reset':
      return INITIAL;
  }
}

/** Dev only: open ?step=1..7 to jump straight to a screen with sample data (for QA screenshots). */
export function initialState(): GameState {
  if (!import.meta.env.DEV) return INITIAL;
  const q = new URLSearchParams(location.search);
  const step = Number(q.get('step'));
  if (!(step >= 1 && step <= 7)) return INITIAL;
  return {
    step: step as Step,
    name: 'Bruno',
    pet: (q.get('pet') as PetType) ?? 'puppy',
    breed: 'Labrador',
    ingredients: step >= 4 ? ['fish', 'rice'] : [],
    guess: 20,
  };
}
