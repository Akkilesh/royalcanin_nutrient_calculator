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

/**
 * Preloaded images are kept referenced for the app's lifetime and decoded up front. A bare `new Image()`
 * can be garbage-collected, and the browser then re-fetches or re-checks the file when its screen mounts,
 * so the artwork would pop in after the screen appears (measured ~90 ms locally, longer on kiosk Wi-Fi).
 */
const preloaded: HTMLImageElement[] = [];
function preload(src: string) {
  const img = new Image();
  img.src = src;
  img.decode().catch(() => {}); // a failed decode just means it loads normally later
  preloaded.push(img);
}

export default function App() {
  const [s, dispatch] = useReducer(reducer, undefined, initialState);

  // Warm the cache so every screen change is instant (important on the LED kiosk).
  useEffect(() => {
    if (preloaded.length) return; // StrictMode runs effects twice in dev
    for (let n = 1; n <= 7; n++) preload(screenSrc(n));
    BUTTONS.forEach((b) => preload(asset(`${b}.png`)));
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
    <>
    {/* Landscape phones: the 9:16 game would be ~220 px wide with untappable fields, so ask to rotate (CSS shows it). */}
    <div className="rotate-hint" role="alert">
      <span className="rotate-hint__icon" aria-hidden>⟳</span>
      <span>Please rotate your phone to portrait to play</span>
    </div>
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
    </>
  );
}
