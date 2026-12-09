import { motion } from 'motion/react';
import { at, px } from '../lib/layout';

/** Square outline checkbox drawn to match the mockups (white on red or red on white). */
export function Checkbox({ checked, x, y, size, color, stroke = 4 }: { checked: boolean; x: number; y: number; size: number; color: string; stroke?: number }) {
  return (
    <span className="checkbox" aria-hidden style={{ ...at(x, y, size, size), borderColor: color, borderWidth: px(checked ? stroke * 1.75 : stroke) }}>
      <svg viewBox="0 0 24 24" fill="none">
        <motion.path
          d="M4.5 12.5 L9.5 18 L20 5"
          stroke={color}
          strokeWidth={checked ? 4 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.25 }}
        />
      </svg>
    </span>
  );
}
