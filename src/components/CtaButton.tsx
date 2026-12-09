import { motion } from 'motion/react';
import { asset, at } from '../lib/layout';

interface Props {
  img: 'ready_chef' | 'get_started' | 'build_bowl' | 'submit' | 'get_nutrional_score';
  label: string;
  /** Box of the whole PNG in reference pixels. */
  x: number;
  y: number;
  w: number;
  onClick: () => void;
  delay?: number;
}

/** The supplied button artwork, as a real <button> with press feedback. */
export function CtaButton({ img, label, x, y, w, onClick, delay = 0.25 }: Props) {
  return (
    <motion.button
      type="button"
      className="cta"
      style={at(x, y, w)}
      onClick={onClick}
      aria-label={label}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.95 }}
    >
      <img src={asset(`${img}.png`)} alt="" draggable={false} />
    </motion.button>
  );
}

/** Same look as the artwork buttons, drawn in CSS (for labels we have no PNG for). */
export function CssButton({ label, x, y, w, h, onClick, delay = 0 }: { label: string; x: number; y: number; w: number; h: number; onClick: () => void; delay?: number }) {
  return (
    <motion.button
      type="button"
      className="css-cta"
      style={at(x, y, w, h)}
      onClick={onClick}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45 }}
      whileTap={{ scale: 0.95 }}
    >
      <span>{label}</span>
    </motion.button>
  );
}
