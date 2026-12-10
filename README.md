# Royal Canin – Build A Bowl

An interactive 7-screen quiz. Players build a bowl from 2 ingredients, guess how many nutrients it has,
and see how many AAFCO-required nutrients it actually covers. Runs on a **50" portrait LED** and on **phones**.

**Stack:** Vite 8 · React 19 · TypeScript · Motion (animations) · self-hosted Barlow font. No backend.

**Images:** `public/assets` holds the original artwork (`1.webp`–`7.webp`, button PNGs), served unchanged at every screen size.

## Run

```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN, for testing on a phone)
npm run build      # static site in dist/; host it on any web server or CDN
npm run preview    # serve the production build locally
npm run nutrients  # re-import data/nutrient-sheet.html into the app
```

## 50" portrait LED

The artwork is **2250 × 4000 px (9:16)**, the same shape as a portrait 50" display, so it fills the screen edge to edge at:

| Display | Resolution (portrait) | Result |
|---|---|---|
| 50" Full HD | 1080 × 1920 | fills exactly, no borders |
| 50" 4K UHD | 2160 × 3840 | fills exactly, no borders |

Windows display scaling (100–200 %) doesn't matter: the shape stays 9:16. Any other shape (phones, desktop) shows the
full 9:16 artwork centred, with the extra space filled in the screen's own background colour.

Launch on the device: set the display to Portrait, then run `kiosk/start-kiosk.bat` (edit `APP_URL` in it first).

## LED kiosk mode

Open the app once with `?kiosk=1` (remembered on that device; `?kiosk=0` turns it off). This:
- shows a built-in on-screen keyboard (the OS keyboard is unreliable in kiosk browsers),
- resets to the welcome screen after 60 s without touches (`IDLE_RESET_MS` in `src/lib/kiosk.ts`),
- hides the cursor, blocks the right-click menu,
- goes fullscreen on the first touch (if Chrome was not started with `--kiosk`).

On every device (kiosk or not) the result screen returns to the welcome screen after 60 s if PLAY AGAIN is not tapped (`RESULT_TIMEOUT_MS` in `src/lib/kiosk.ts`).


## How it scales

The art is 9:16. The stage is the largest 9:16 box that fits the screen. Every overlay is positioned in
"reference pixels" of the 1449×2576 mockup (`--u` in `src/styles.css`, `at()` in `src/lib/layout.ts`), so it
stays aligned with the artwork at 1080×1920, 2160×3840 or on a phone. Extra space on taller phones is filled
with the screen's own background colour.

## Scoring

For each AAFCO row of the chosen pet:

```
bowl value  = ingredient 1 value + ingredient 2 value      (100 g each, DM basis, AAFCO units)
has it?     = bowl value >= minimum  AND  (no maximum OR bowl value <= maximum)
bowl score  = number of rows that pass
```

- `src/data/requirements.ts`: the AAFCO tables. Kitten = **41**, Cat = **41** (client's list: each nutrient once,
  Copper and Taurine use the extruded minimum, Met-Cys / Phe-Tyr / EPA+DHA not counted separately, adult alpha-linolenic
  acid uses the kitten minimum). Puppy = **37**, Dog = **36** (each nutrient once: Met-Cys / Phe-Tyr / EPA+DHA not counted separately; ND rows are not counted; ratio rows such as Ca:P and the 30:1 fatty-acid ratio are not counted).
- **Ingredient data** comes from the client sheet `data/nutrient-sheet.html` (per 100 g DM). To update it, replace that
  file and run `npm run nutrients`. That regenerates `src/data/sheet.generated.ts` with exact values; never edit it by hand.
  The importer fixes unit labels that don't match the numbers (each fix is marked `// sheet says "g"`), and blank/#N/A cells
  count as 0. Met+Cys / Phe+Tyr / EPA+DHA use the combined row, or the sum of their parts when that row is blank.
  Values are converted to AAFCO units (g→%, mg→mg/kg ×10, µg→mg/kg ÷100, IU→IU/kg ×10).
- `src/lib/score.ts`: the calculation above.

Dev QA shortcut: `http://localhost:5173/?step=7&pet=kitten` jumps to any screen with sample data (dev builds only).
