import { motion, useIsPresent } from 'motion/react';
import type { ReactNode } from 'react';
import { asset } from '../lib/layout';

export const SCREEN_BG: Record<number, string> = { 1: 'red', 2: 'white', 3: 'red', 4: 'white', 5: 'red', 6: 'white', 7: 'red' };

/** Original screen artwork (2250×4000), used as-is on every screen size. */
export const screenSrc = (n: number) => asset(`${n}.webp`);

/** One full-bleed 9:16 screen: the artwork plus absolutely positioned overlays. */
export function ScreenFrame({ n, children, label }: { n: number; children?: ReactNode; label: string }) {
  // While a screen fades out it must not catch taps meant for the screen fading in.
  const isPresent = useIsPresent();
  return (
    <motion.section
      className="screen"
      aria-label={label}
      aria-hidden={!isPresent}
      style={{ pointerEvents: isPresent ? 'auto' : 'none', zIndex: isPresent ? 1 : 0 }}
      initial={{ opacity: 0, scale: 1.015 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.99 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <img className="screen-bg" src={screenSrc(n)} alt="" draggable={false} />
      {children}
    </motion.section>
  );
}
