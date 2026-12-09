import { AnimatePresence } from 'motion/react';
import { useEffect, useReducer } from 'react';
import { SCREEN_BG, screenSrc } from './components/ScreenFrame';
import { IDLE_RESET_MS, IS_KIOSK } from './lib/kiosk';
import { asset } from './lib/layout';
import { PetDetails, PetName, Welcome } from './screens/Screens1to3';
import { GuessSlider, PickIngredients } from './screens/Screens4to5';
import { Loading, Result } from './screens/Screens6to7';
import { initialState, reducer } from './state';

const BUTTONS = ['ready_chef', 'get_started', 'build_bowl', 'submit', 'get_nutrional_score'];

export default function App() {
  const [s, dispatch] = useReducer(reducer, undefined, initialState);

  // Warm the cache so every screen change is instant (important on the LED kiosk).
  useEffect(() => {
    for (let n = 1; n <= 7; n++) {
      new Image().src = screenSrc(n);
    }
    BUTTONS.forEach((b) => (new Image().src = asset(`${b}.png`)));
  }, []);

  // Letterbox colour follows the current screen so the 9:16 art blends into any display.
  useEffect(() => {
    document.documentElement.dataset.bg = SCREEN_BG[s.step];
  }, [s.step]);

  // Kiosk: return to the start after a period without touches.
  useEffect(() => {
    if (!IS_KIOSK || s.step === 1) return;
    let t = setTimeout(() => dispatch({ type: 'reset' }), IDLE_RESET_MS);
    const bump = () => {
      clearTimeout(t);
      t = setTimeout(() => dispatch({ type: 'reset' }), IDLE_RESET_MS);
    };
    const events = ['pointerdown', 'keydown', 'input'] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => {
      clearTimeout(t);
      events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [s.step]);

  const props = { s, dispatch };
  return (
    <main className="stage">
      <AnimatePresence initial={false}>
        {s.step === 1 && <Welcome key={1} {...props} />}
        {s.step === 2 && <PetName key={2} {...props} />}
        {s.step === 3 && <PetDetails key={3} {...props} />}
        {s.step === 4 && <PickIngredients key={4} {...props} />}
        {s.step === 5 && <GuessSlider key={5} {...props} />}
        {s.step === 6 && <Loading key={6} {...props} />}
        {s.step === 7 && <Result key={7} {...props} />}
      </AnimatePresence>
    </main>
  );
}
