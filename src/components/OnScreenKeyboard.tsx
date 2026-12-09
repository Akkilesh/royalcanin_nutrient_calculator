import { motion } from 'motion/react';
import { useState } from 'react';
import { at } from '../lib/layout';

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['⇧', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'],
];

/** Touch keyboard for the LED kiosk (the OS keyboard is unreliable in kiosk browsers). */
export function OnScreenKeyboard({ value, onChange, onDone, maxLength }: { value: string; onChange: (v: string) => void; onDone: () => void; maxLength: number }) {
  const [shift, setShift] = useState(value.length === 0);
  const press = (k: string) => {
    if (k === '⌫') return onChange(value.slice(0, -1));
    if (k === '⇧') return setShift((s) => !s);
    if (value.length >= maxLength) return;
    const ch = k === 'SPACE' ? ' ' : shift ? k : k.toLowerCase();
    onChange(value + ch);
    if (shift && k !== 'SPACE') setShift(false);
    if (k === 'SPACE') setShift(true);
  };
  return (
    <motion.div
      className="osk"
      style={at(60, 2050, 1329, 470)}
      initial={{ y: '40%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '40%', opacity: 0 }}
      transition={{ type: 'spring', damping: 26, stiffness: 300 }}
      // Keep focus on the input while typing.
      onPointerDown={(e) => e.preventDefault()}
    >
      {ROWS.map((row, i) => (
        <div className="osk-row" key={i}>
          {row.map((k) => (
            <button key={k} type="button" className={`osk-key ${k === '⇧' && shift ? 'is-on' : ''} ${k.length > 1 || k === '⇧' || k === '⌫' ? 'osk-key--wide' : ''}`} onClick={() => press(k)}>
              {k.length === 1 && k !== '⇧' && k !== '⌫' && !shift ? k.toLowerCase() : k}
            </button>
          ))}
        </div>
      ))}
      <div className="osk-row">
        <button type="button" className="osk-key osk-key--space" onClick={() => press('SPACE')}>space</button>
        <button type="button" className="osk-key osk-key--done" onClick={onDone}>Done</button>
      </div>
    </motion.div>
  );
}
