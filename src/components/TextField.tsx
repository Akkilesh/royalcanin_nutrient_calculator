import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { useEffect, useState } from 'react';
import { IS_KIOSK } from '../lib/kiosk';
import { at, ERROR_FONT, px } from '../lib/layout';
import { OnScreenKeyboard } from './OnScreenKeyboard';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: 'onWhite' | 'onRed';
  label: string;
  placeholder?: string;
  error?: string | null;
  maxLength?: number;
}

/** Text input laid over the artwork. In kiosk mode it opens the on-screen keyboard. */
export function TextField({ value, onChange, onSubmit, x, y, w, h, tone, label, placeholder, error, maxLength = 24 }: Props) {
  const [kbOpen, setKbOpen] = useState(false);
  // Shake when an error appears. (Never remount the input: that would drop focus and close the keyboard.)
  const [scope, animate] = useAnimate();
  useEffect(() => {
    if (error && scope.current) animate(scope.current, { x: [0, -14, 14, -10, 10, 0] }, { duration: 0.4 });
  }, [error, animate, scope]);
  return (
    <>
      <div ref={scope} style={at(x, y, w, h)}>
        <input
          className={`field field--${tone}`}
          aria-label={label}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          inputMode={IS_KIOSK ? 'none' : 'text'}
          onFocus={() => IS_KIOSK && setKbOpen(true)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
              onSubmit();
            }
          }}
        />
      </div>
      <AnimatePresence>
        {error && (
          <motion.p
            className={`field-error field-error--${tone}`}
            style={{ ...at(x, y + h + 14, w), fontSize: px(ERROR_FONT) }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="alert"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {IS_KIOSK && kbOpen && (
          <OnScreenKeyboard
            value={value}
            maxLength={maxLength}
            onChange={onChange}
            onDone={() => {
              setKbOpen(false);
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
