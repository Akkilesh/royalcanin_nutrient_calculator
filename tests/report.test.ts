// Tests for the game report (src/lib/report.ts): the row sent to the Google Sheet, offline queueing, retries and CSV.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { buildPlayRecord, flushPlays, playsToCsv, readPlays, recordPlay, type PlayRecord } from '../src/lib/report';
import { scoreBowl } from '../src/lib/score';

// A minimal in-memory localStorage for Node.
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const URL_ = 'https://example.test/exec';
const game = { name: 'Bruno ', pet: 'puppy' as const, breed: 'Labrador', ingredients: ['rice', 'fish'] as const, guess: 20 };
const make = (over: Partial<typeof game> = {}) => {
  const g = { ...game, ...over, ingredients: [...(over.ingredients ?? game.ingredients)] };
  return buildPlayRecord(g, scoreBowl(g.pet, g.ingredients), 'Kiosk', new Date('2026-12-11T10:30:00Z'));
};

/** A fake sheet: records every request, answers like the Apps Script (or fails when told to). */
function fakeSheet() {
  const received: PlayRecord[][] = [];
  let mode: 'ok' | 'offline' | 'error' = 'ok';
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    if (mode === 'offline') throw new TypeError('Failed to fetch');
    const plays = JSON.parse(String(init.body)).plays as PlayRecord[];
    received.push(plays);
    const body = mode === 'ok' ? { ok: true, added: plays.length } : { ok: false, error: 'boom' };
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { received, fetchImpl, set: (m: typeof mode) => (mode = m) };
}

beforeEach(() => store.clear());

test('a game becomes one record with everything the report needs', () => {
  const r = make();
  const score = scoreBowl('puppy', ['rice', 'fish']);
  assert.equal(r.petName, 'Bruno');
  assert.equal(r.pet, 'puppy');
  assert.equal(r.breed, 'Labrador');
  assert.equal(r.device, 'Kiosk');
  assert.equal(r.time, '2026-12-11T10:30:00.000Z');
  assert.deepEqual([r.ingredient1, r.ingredient2], ['Fish', 'Rice']); // alphabetical
  assert.equal(r.guess, 20);
  assert.equal(r.met, score.met);
  assert.equal(r.required, 36);
  assert.equal(r.covered.length + r.missing.length, 36);
  assert.ok(Math.abs(r.scorePct - score.met / 36) < 0.001);
  assert.ok(r.id.length >= 8);
  assert.notEqual(make().id, make().id);
});

test('the same two ingredients give the same bowl whatever order they were picked in', () => {
  const a = make({ ingredients: ['rice', 'fish'] as any });
  const b = make({ ingredients: ['fish', 'rice'] as any });
  assert.deepEqual([a.ingredient1, a.ingredient2], [b.ingredient1, b.ingredient2]);
});

test('games are sent to the sheet and marked as sent', async () => {
  const sheet = fakeSheet();
  store.set('rc-bowl-plays', JSON.stringify([make(), make()]));
  await flushPlays(URL_, sheet.fetchImpl);
  assert.equal(sheet.received.length, 1);
  assert.equal(sheet.received[0].length, 2);
  assert.ok(!('sent' in sheet.received[0][0]), 'the local "sent" flag is not sent to the sheet');
  assert.ok(readPlays().every((p) => p.sent));
  await flushPlays(URL_, sheet.fetchImpl);
  assert.equal(sheet.received.length, 1, 'nothing is re-sent once the sheet confirmed it');
});

test('offline: games stay saved on the device and go out on the next try', async () => {
  const sheet = fakeSheet();
  sheet.set('offline');
  store.set('rc-bowl-plays', JSON.stringify([make()]));
  await flushPlays(URL_, sheet.fetchImpl);
  assert.equal(readPlays().length, 1);
  assert.equal(readPlays()[0].sent, undefined);
  sheet.set('ok');
  await flushPlays(URL_, sheet.fetchImpl);
  assert.equal(sheet.received.length, 1);
  assert.equal(readPlays()[0].sent, true);
});

test('a script error is not treated as delivered', async () => {
  const sheet = fakeSheet();
  sheet.set('error');
  store.set('rc-bowl-plays', JSON.stringify([make()]));
  await flushPlays(URL_, sheet.fetchImpl);
  assert.equal(readPlays()[0].sent, undefined);
});

test('many queued games are sent in batches of 25', async () => {
  const sheet = fakeSheet();
  store.set('rc-bowl-plays', JSON.stringify(Array.from({ length: 60 }, () => make())));
  await flushPlays(URL_, sheet.fetchImpl);
  assert.deepEqual(sheet.received.map((b) => b.length), [25, 25, 10]);
  assert.ok(readPlays().every((p) => p.sent));
});

test('without a sheet URL games are only saved on the device', async () => {
  recordPlay(make());
  assert.equal(readPlays().length, 1);
  assert.equal(readPlays()[0].sent, undefined);
});

test('CSV has a header row and one row per game, with commas and quotes escaped', () => {
  const r = { ...make(), breed: 'Shih Tzu, "Toy"' };
  const lines = playsToCsv([r]).replace('﻿', '').split('\r\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('Date & time,Device,Pet name,Pet type,Breed'));
  assert.ok(lines[1].includes('"Shih Tzu, ""Toy"""'));
  assert.ok(lines[1].includes(`${r.met},36,`));
});
