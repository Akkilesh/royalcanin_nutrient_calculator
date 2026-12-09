/**
 * Kiosk mode (for the 50" LED touch screen): add ?kiosk=1 to the URL once; it is remembered.
 * Turns on the on-screen keyboard, idle auto-reset and blocks leaving the app. ?kiosk=0 turns it off.
 */
const KEY = 'rc-bowl-kiosk';
const param = new URLSearchParams(location.search).get('kiosk');
if (param === '1') localStorage.setItem(KEY, '1');
if (param === '0') localStorage.removeItem(KEY);

export const IS_KIOSK = localStorage.getItem(KEY) === '1';
export const IDLE_RESET_MS = 60_000;
/** The result screen returns to the start after this long without PLAY AGAIN, on every device. */
export const RESULT_TIMEOUT_MS = 60_000;
