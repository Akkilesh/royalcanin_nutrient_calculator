import { motion } from 'motion/react';
import { useState } from 'react';
import { Checkbox } from '../components/Checkbox';
import { CtaButton } from '../components/CtaButton';
import { ScreenFrame } from '../components/ScreenFrame';
import { TextField } from '../components/TextField';
import type { PetType } from '../data/requirements';
import { at, ERROR_FONT, px } from '../lib/layout';
import { capitalizeWords } from '../lib/text';
import type { Action, GameState } from '../state';

type P = { s: GameState; dispatch: React.Dispatch<Action> };

export function Welcome({ dispatch }: P) {
  return (
    <ScreenFrame n={1} label="Welcome">
      <CtaButton img="ready_chef" label="Ready chef?" x={410} y={1595} w={630} onClick={() => dispatch({ type: 'go', step: 2 })} delay={0.5} />
    </ScreenFrame>
  );
}

/** Letters in any language, with spaces, apostrophes, hyphens and dots between them (D'Artagnan, Mary-Jane, Dr. Paws). No digits or other symbols. */
const VALID_NAME = /^\p{L}[\p{L}\p{M} '’.-]*$/u;

export function PetName({ s, dispatch }: P) {
  const [error, setError] = useState<string | null>(null);
  const next = () => {
    const name = s.name.trim().replace(/\s+/g, ' ');
    if (!name) return setError("Please enter your pet's name");
    if (!VALID_NAME.test(name)) return setError('Letters only, no numbers or symbols');
    dispatch({ type: 'set', patch: { name } });
    dispatch({ type: 'go', step: 3 });
  };
  return (
    <ScreenFrame n={2} label="Pet's name">
      <TextField
        label="Pet's name"
        tone="onWhite"
        x={137} y={1280} w={1168} h={150}
        value={s.name}
        error={error}
        onChange={(v) => { setError(null); dispatch({ type: 'set', patch: { name: v } }); }}
        onSubmit={next}
        format={capitalizeWords}
      />
      <CtaButton img="get_started" label="Get started" x={359} y={1510} w={734} onClick={next} />
    </ScreenFrame>
  );
}

const PETS: { id: PetType; label: string; y: number }[] = [
  { id: 'puppy', label: 'Puppy', y: 642 },
  { id: 'dog', label: 'Dog', y: 870 },
  { id: 'kitten', label: 'Kitten', y: 1102 },
  { id: 'cat', label: 'Cat', y: 1336 },
];

export function PetDetails({ s, dispatch }: P) {
  const [error, setError] = useState<string | null>(null);
  const next = () => {
    if (!s.pet) return setError('Please choose puppy, dog, kitten or cat');
    dispatch({ type: 'set', patch: { breed: s.breed.trim() } });
    dispatch({ type: 'go', step: 4 });
  };
  return (
    <ScreenFrame n={3} label="Pet type and breed">
      <div role="radiogroup" aria-label="Is your pet a">
        {PETS.map((p) => {
          const on = s.pet === p.id;
          return (
            <motion.button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={p.label}
              className="hotspot"
              style={at(120, p.y - 105, 760, 210)}
              whileTap={{ scale: 0.97 }}
              onClick={() => { setError(null); dispatch({ type: 'set', patch: { pet: p.id } }); }}
            >
              <Checkbox checked={on} x={23} y={70} size={70} color="#fff" />
              <motion.span className="ring ring--white" style={at(118, -2, 214, 214)} initial={false} animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.9 }} />
            </motion.button>
          );
        })}
      </div>
      {error && <p className="field-error field-error--onRed center" style={{ ...at(100, 2085, 1249), fontSize: px(ERROR_FONT) }} role="alert">{error}</p>}
      <TextField
        label="What breed are they?"
        tone="onRed"
        x={137} y={1625} w={1168} h={150}
        value={s.breed}
        onChange={(v) => dispatch({ type: 'set', patch: { breed: v } })}
        onSubmit={next}
        maxLength={32}
      />
      <CtaButton img="build_bowl" label="Build a bowl" x={410} y={1870} w={630} onClick={next} />
    </ScreenFrame>
  );
}
