import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CssButton } from '../components/CtaButton';
import { ScreenFrame } from '../components/ScreenFrame';
import { IS_KIOSK, RESULT_TIMEOUT_MS } from '../lib/kiosk';
import { buildPlayRecord, recordPlay } from '../lib/report';
import { asset, at, px, RED } from '../lib/layout';
import { logBowlCalculation } from '../lib/explain';
import { scoreBowl } from '../lib/score';
import type { Action, GameState } from '../state';

type P = { s: GameState; dispatch: React.Dispatch<Action> };

const SEGMENTS = 36;
const R_IN = 363;
const R_OUT = 443;
const HALF = 3.1; // half-width of a segment, degrees

function wedge(i: number) {
  const a = (i * 360) / SEGMENTS;
  const pt = (r: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(rad)).toFixed(1)} ${(r * Math.sin(rad)).toFixed(1)}`;
  };
  return `M${pt(R_IN, a - HALF * 1.12)} L${pt(R_OUT, a - HALF)} L${pt(R_OUT, a + HALF)} L${pt(R_IN, a + HALF * 1.12)} Z`;
}

const LOAD_MS = 3600;

export function Loading({ s, dispatch }: P) {
  const [p, setP] = useState(0);
  const paths = useMemo(() => Array.from({ length: SEGMENTS }, (_, i) => wedge(i)), []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controls = animate(0, 100, {
      duration: LOAD_MS / 1000,
      ease: [0.45, 0.05, 0.35, 1],
      onUpdate: (v) => setP(v),
      onComplete: () => {
        timer = setTimeout(() => dispatch({ type: 'go', step: 7 }), 450);
      },
    });
    return () => {
      controls.stop();
      clearTimeout(timer);
    };
  }, [dispatch]);

  const head = (p / 100) * SEGMENTS;
  return (
    <ScreenFrame n={6} label="Loading your score">
      <svg className="loader" style={at(724 - 460, 993 - 460, 920, 920)} viewBox="-460 -460 920 920" aria-hidden>
        {paths.map((d, i) => {
          let opacity: number;
          if (i < head) opacity = 0.6 + 0.4 * (i / Math.max(head, 1)); // filled: deepens towards the head
          else opacity = 0.05 + 0.5 * ((i - head) / SEGMENTS); // unfilled: palest just after the head
          if (p >= 100) opacity = 1;
          return <path key={i} d={d} fill={RED} opacity={opacity} />;
        })}
      </svg>
      <div className="loader-pct" style={{ ...at(264, 993 - 160, 920, 320), fontSize: px(250) }} role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
        {Math.round(p)}%
      </div>
      <p className="loader-text" style={{ ...at(120, 1525, 1209), fontSize: px(86) }}>
        Loading the nutritional score of {s.name ? <>{s.name}&rsquo;s</> : 'your'} bowl!
      </p>
    </ScreenFrame>
  );
}

function CountUp({ to, delay }: { to: number; delay: number }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    const c = animate(mv, to, { duration: 1.1, delay, ease: 'easeOut' });
    return () => c.stop();
  }, [mv, to, delay]);
  return <motion.span>{rounded}</motion.span>;
}

function NumberBox({ value, x, y, w, h, delay, fontSize = 112 }: { value: number; x: number; y: number; w: number; h: number; delay: number; fontSize?: number }) {
  return (
    <motion.span
      className="num-box"
      style={{ ...at(x, y, w, h), fontSize: px(fontSize) }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: 'spring', damping: 14, stiffness: 220 }}
    >
      <CountUp to={value} delay={delay + 0.1} />
    </motion.span>
  );
}

export function Result({ s, dispatch }: P) {
  const score = useMemo(() => (s.pet ? scoreBowl(s.pet, s.ingredients) : null), [s.pet, s.ingredients]);
  useEffect(() => {
    if (s.pet && score) logBowlCalculation(s.pet, s.ingredients, score, s.guess);
  }, [s.pet, s.ingredients, s.guess, score]);
  // Report the game once (the ref survives React StrictMode's double effect run in dev).
  const reported = useRef(false);
  useEffect(() => {
    if (reported.current || !s.pet || !score) return;
    reported.current = true;
    const device = IS_KIOSK ? 'Kiosk' : matchMedia('(pointer: coarse)').matches ? 'Phone' : 'Desktop';
    recordPlay(buildPlayRecord({ name: s.name, pet: s.pet, breed: s.breed, ingredients: s.ingredients, guess: s.guess }, score, device));
  }, [s.name, s.pet, s.breed, s.ingredients, s.guess, score]);
  // Back to the welcome screen if nobody taps PLAY AGAIN within 60 s (phone and kiosk alike).
  useEffect(() => {
    const t = setTimeout(() => dispatch({ type: 'reset' }), RESULT_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [dispatch]);
  if (!score || !s.pet) return null;

  return (
    <ScreenFrame n={7} label="Your result">
      <NumberBox value={s.guess} x={770} y={542} w={244} h={116} delay={0.35} />
      <NumberBox value={score.met} x={908} y={1007} w={244} h={116} delay={0.9} />

      {/* The art says "Your kitten needs"; repaint that line for the chosen pet. */}
      <div className="patch" style={at(125, 1358, 1225, 118)} />
      <motion.div
        className="needs-line"
        style={{ ...at(137, 1368, 1196, 100), fontSize: px(80) }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <span>Your {s.pet} needs </span>
        <NumberBoxInline value={score.required} delay={1.45} />
        <span> nutrients</span>
      </motion.div>

      <motion.div
        className="qr-block"
        style={at((1449 - 600) / 2, 1780, 600)}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.9, type: 'spring', damping: 16, stiffness: 200 }}
      >
        <img
          className="qr-code"
          src={asset('qr-code.png')}
          alt="QR code: visit Royal Canin India"
          draggable={false}
          style={{ width: px(360), height: px(360) }}
        />
        <p className="qr-caption" style={{ fontSize: px(56), marginTop: px(16) }}>
          Scan to know more
        </p>
      </motion.div>

      <CssButton label="PLAY AGAIN" x={410} y={2290} w={630} h={180} delay={2.2} onClick={() => dispatch({ type: 'reset' })} />
    </ScreenFrame>
  );
}

function NumberBoxInline({ value, delay }: { value: number; delay: number }) {
  return (
    <motion.span
      className="num-box num-box--inline"
      style={{ width: px(205), height: px(100), fontSize: px(96) }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: 'spring', damping: 14, stiffness: 220 }}
    >
      <CountUp to={value} delay={delay + 0.1} />
    </motion.span>
  );
}
