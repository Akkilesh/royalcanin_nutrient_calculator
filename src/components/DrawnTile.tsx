import { at, px, RED } from '../lib/layout';

/**
 * An ingredient tile drawn in the style of the Screen 4 artwork (red circle, white line icon,
 * red two-line label). Used for Chicken, which is not in the supplied artwork.
 * Replace with the designer's art when available.
 */
export function DrawnTile({ x, y, name, grams }: { x: number; y: number; name: string; grams: number }) {
  const d = 216; // circle diameter in reference px, same as the artwork
  return (
    <>
      <svg style={at(x - d / 2, y - d / 2, d, d)} viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="50" fill={RED} />
        <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          {/* hen, side view */}
          <path d="M31 55 C31 45 39 40 50 42 L55 32 C56 26 61 23 66 24 C71 25 73 30 71 35 L69 41 C77 45 79 55 75 63 C71 71 61 75 50 75 C39 75 31 67 31 55 Z" />
          <path d="M31 55 C24 52 21 44 24 36 C27 41 30 44 35 46" />
          <path d="M62 24 C61 19 64 16 67 18 C69 14 73 16 72 21" />
          <path d="M71 29 L78 31.5 L71 34" />
          <path d="M44 56 C49 63 59 62 63 54" />
          <path d="M48 75 L48 84 M44 84 L52 84 M58 74 L58 84 M54 84 L62 84" />
          <circle cx="65.5" cy="29" r="1.3" fill="#fff" stroke="none" />
        </g>
      </svg>
      <span className="drawn-label" style={{ ...at(x - 160, y + 130, 320), fontSize: px(42) }} aria-hidden>
        {name}
        <br />
        ({grams} Gms)
      </span>
    </>
  );
}
