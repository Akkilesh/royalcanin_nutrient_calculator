import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Checkbox } from '../components/Checkbox';
import { DrawnTile } from '../components/DrawnTile';
import { CtaButton } from '../components/CtaButton';
import { ScreenFrame } from '../components/ScreenFrame';
import { INGREDIENTS } from '../data/ingredients';
import { at, ERROR_FONT, px, RED } from '../lib/layout';
import type { Action, GameState } from '../state';

type P = { s: GameState; dispatch: React.Dispatch<Action> };

export function PickIngredients({ s, dispatch }: P) {
  const [error, setError] = useState<string | null>(null);
  const next = () => {
    if (s.ingredients.length < 2) return setError(`Pick ${2 - s.ingredients.length} more ingredient${s.ingredients.length === 1 ? '' : 's'}`);
    dispatch({ type: 'go', step: 5 });
  };
  return (
    <ScreenFrame n={4} label="Pick 2 ingredients">
      {INGREDIENTS.filter((i) => i.drawnTile).map((i) => (
        <DrawnTile key={i.id} x={i.icon.x} y={i.icon.y} name={i.name} />
      ))}
      {INGREDIENTS.map((ing) => {
        const on = s.ingredients.includes(ing.id);
        const { x, y } = ing.icon;
        return (
          <motion.button
            key={ing.id}
            type="button"
            className="hotspot"
            aria-pressed={on}
            aria-label={`${ing.name}, 100 grams`}
            style={at(x - 150, y - 115, 300, 420)}
            whileTap={{ scale: 0.95 }}
            onClick={() => { setError(null); dispatch({ type: 'toggleIngredient', id: ing.id }); }}
          >
            <motion.span className="ring ring--red" style={at(150 - 124, 115 - 124, 248, 248)} initial={false} animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.9 }} />
            <Checkbox checked={on} x={150 - 27} y={366} size={54} color={RED} stroke={3} />
          </motion.button>
        );
      })}
      <AnimatePresence>
        {error && (
          <motion.p className="field-error field-error--onWhite center" style={{ ...at(100, 2440, 1249), fontSize: px(ERROR_FONT) }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alert">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      <CtaButton img="submit" label="Submit" x={359} y={2178} w={734} onClick={next} />
    </ScreenFrame>
  );
}

const TRACK_L = 217;
const TRACK_R = 1232;

export function GuessSlider({ s, dispatch }: P) {
  const pct = (s.guess - 1) / 99;
  const thumbX = TRACK_L + pct * (TRACK_R - TRACK_L);
  return (
    <ScreenFrame n={5} label="Guess the nutrients">
      <span className="slider-label" style={{ ...at(163, 930, 100), fontSize: px(62) }}>1</span>
      <span className="slider-label" style={{ ...at(1140, 930, 140), fontSize: px(62) }}>100</span>

      <div className="slider-outer" style={at(152, 1032, 1145, 158)} />
      <div className="slider-track" style={at(TRACK_L, 1073, TRACK_R - TRACK_L, 77)}>
        <div className="slider-fill" style={{ width: `${pct * 100}%` }} />
      </div>
      <div className="slider-bubble" style={{ ...at(thumbX - 62, 932, 124, 76), fontSize: px(58) }}>
        {s.guess}
      </div>
      <input
        type="range"
        className="slider-input"
        style={at(TRACK_L - 30, 900, TRACK_R - TRACK_L + 60, 300)}
        min={1}
        max={100}
        value={s.guess}
        aria-label="How many nutrients do you think this bowl has?"
        onChange={(e) => dispatch({ type: 'set', patch: { guess: Number(e.target.value) } })}
      />
      <CtaButton img="get_nutrional_score" label="Get nutritional score" x={180} y={1427} w={1090} onClick={() => dispatch({ type: 'go', step: 6 })} />
    </ScreenFrame>
  );
}
