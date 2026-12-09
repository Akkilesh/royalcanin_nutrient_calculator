/**
 * All positions come from the 1449×2576 reference mockups (the 2250×4000 art at 64.4%).
 * `--u` is one reference pixel, so overlays stay aligned with the artwork at any size:
 * phone, desktop, or a 4K portrait LED wall.
 */
export const REF_W = 1449;
export const REF_H = 2576;

export const px = (n: number) => `calc(var(--u) * ${n})`;

export function at(x: number, y: number, w?: number, h?: number): React.CSSProperties {
  return {
    position: 'absolute',
    left: px(x),
    top: px(y),
    ...(w !== undefined ? { width: px(w) } : {}),
    ...(h !== undefined ? { height: px(h) } : {}),
  };
}

export const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;

export const RED = '#ED001A';

/** Validation message size, in reference px (shared by every screen). */
export const ERROR_FONT = 56;
