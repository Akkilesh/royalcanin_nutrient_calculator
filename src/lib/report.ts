/**
 * Game report: every finished game is saved on the device first, then sent to the client's Google Sheet.
 *
 *  - Saved in localStorage before sending, so a game is never lost if the Wi-Fi drops.
 *  - Unsent games are retried on start-up, when the device comes back online, and every minute.
 *  - Each game has a unique id and the sheet script skips ids it already has, so a retry never adds a duplicate row.
 *  - Open the app with ?report=1 to see this device's games and download them as CSV (src/screens/ReportPage.tsx).
 *
 * Setup: see apps-script/README.md. Paste the Web app URL into REPORT_URL below.
 */
import { INGREDIENT_BY_ID, type IngredientId } from '../data/ingredients';
import type { PetType } from '../data/requirements';
import type { BowlScore } from './score';

/** Paste the Google Apps Script Web app URL here (it ends in /exec). Empty = games are only saved on this device. */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzwvSmFIjfzENF8oDZOHdxQRb2UUlc_os03ZCaLQaH3o1WSLBV3p5A6COJc9VPjOtIj/exec';

/** VITE_REPORT_URL (in .env or the host's settings) overrides SHEET_URL, e.g. to point a test build at a test sheet. */
export const REPORT_URL: string = import.meta.env?.VITE_REPORT_URL || SHEET_URL;

const LOG_KEY = 'rc-bowl-plays';
/** Oldest games are dropped from the device past this many (the sheet keeps everything). */
const MAX_LOCAL = 5000;
/** Games per request (keeps each request small and well under the browser's keepalive limit). */
const BATCH = 25;

export type Device = 'Kiosk' | 'Phone' | 'Desktop';

export interface PlayRecord {
  id: string;
  /** ISO 8601, UTC. The sheet shows it in the spreadsheet's time zone. */
  time: string;
  device: Device;
  petName: string;
  pet: PetType;
  breed: string;
  /** Alphabetical, so "Fish + Rice" and "Rice + Fish" count as the same bowl in the report. */
  ingredient1: string;
  ingredient2: string;
  guess: number;
  met: number;
  required: number;
  /** met / required, 0–1. */
  scorePct: number;
  covered: string[];
  missing: string[];
  /** true once the sheet has confirmed it. */
  sent?: boolean;
}

function newId() {
  // randomUUID needs a secure context (https or localhost); a kiosk on a plain-http LAN address falls back.
  if (typeof globalThis.crypto?.randomUUID === 'function' && globalThis.isSecureContext !== false) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildPlayRecord(
  game: { name: string; pet: PetType; breed: string; ingredients: IngredientId[]; guess: number },
  score: BowlScore,
  device: Device,
  now = new Date(),
): PlayRecord {
  const [ingredient1 = '', ingredient2 = ''] = game.ingredients.map((id) => INGREDIENT_BY_ID[id].name).sort();
  return {
    id: newId(),
    time: now.toISOString(),
    device,
    petName: game.name.trim(),
    pet: game.pet,
    breed: game.breed.trim(),
    ingredient1,
    ingredient2,
    guess: game.guess,
    met: score.met,
    required: score.required,
    scorePct: score.required ? Math.round((score.met / score.required) * 1000) / 1000 : 0,
    covered: score.details.filter((d) => d.met).map((d) => d.label),
    missing: score.details.filter((d) => !d.met).map((d) => d.label),
  };
}

export function readPlays(): PlayRecord[] {
  try {
    const list = JSON.parse(globalThis.localStorage?.getItem(LOG_KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writePlays(list: PlayRecord[]) {
  try {
    globalThis.localStorage?.setItem(LOG_KEY, JSON.stringify(list.slice(-MAX_LOCAL)));
  } catch {
    // Storage full or blocked (private mode): the game can still be sent, it just isn't kept on the device.
  }
}

let flushing: Promise<void> | null = null;

/** Sends every unsent game to the sheet. Safe to call any time; concurrent calls share one run. */
export function flushPlays(url = REPORT_URL, fetchImpl: typeof fetch = globalThis.fetch?.bind(globalThis)): Promise<void> {
  if (!url || !fetchImpl) return Promise.resolve();
  if (flushing) return flushing;
  const run = (async () => {
    try {
      for (;;) {
        const batch = readPlays().filter((p) => !p.sent).slice(0, BATCH);
        if (!batch.length) return;
        // text/plain keeps this a "simple" request: no CORS preflight, which Apps Script cannot answer.
        const res = await fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ plays: batch.map(({ sent: _sent, ...p }) => p) }),
          keepalive: true,
        });
        const reply = (await res.json().catch(() => null)) as { ok?: boolean } | null;
        if (!res.ok || !reply?.ok) return; // try again later
        const done = new Set(batch.map((p) => p.id));
        writePlays(readPlays().map((p) => (done.has(p.id) ? { ...p, sent: true } : p)));
      }
    } catch {
      // Offline or the sheet is unreachable: the games stay queued for the next try.
    }
  })();
  // Cleared only after the run is stored: a run with nothing to send finishes before this line is reached.
  const current: Promise<void> = run.finally(() => {
    if (flushing === current) flushing = null;
  });
  flushing = current;
  return current;
}

/** Saves a finished game on the device and sends it to the sheet. */
export function recordPlay(record: PlayRecord) {
  writePlays([...readPlays(), record]);
  void flushPlays();
}

let started = false;

/** Retries unsent games now, whenever the device comes back online, and every minute. */
export function startReportSync() {
  if (started || !REPORT_URL || typeof window === 'undefined') return;
  started = true;
  void flushPlays();
  window.addEventListener('online', () => void flushPlays());
  setInterval(() => {
    if (readPlays().some((p) => !p.sent)) void flushPlays();
  }, 60_000);
}

const CSV_HEADERS = [
  'Date & time', 'Device', 'Pet name', 'Pet type', 'Breed', 'Ingredient 1', 'Ingredient 2', 'Guess',
  'Nutrients in bowl', 'Nutrients needed', 'Score %', 'Guess vs actual', 'Missing nutrients', 'Covered nutrients',
  'Sent to sheet', 'Game ID',
];

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const localTime = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/** The same columns as the sheet, for Excel. */
export function playsToCsv(list: PlayRecord[]): string {
  const rows = list.map((p) =>
    [
      localTime(p.time), p.device, p.petName, p.pet, p.breed, p.ingredient1, p.ingredient2, p.guess, p.met, p.required,
      `${Math.round(p.scorePct * 100)}%`, p.guess - p.met, p.missing.join(', '), p.covered.join(', '),
      p.sent ? 'Yes' : 'No', p.id,
    ].map(cell).join(','),
  );
  // BOM so Excel reads the file as UTF-8.
  return '﻿' + [CSV_HEADERS.join(','), ...rows].join('\r\n');
}
