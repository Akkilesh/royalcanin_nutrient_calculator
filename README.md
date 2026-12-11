# Royal Canin – Build A Bowl

An interactive 7-screen quiz. Players build a bowl from 2 ingredients, guess how many nutrients it has,
and see how many AAFCO-required nutrients it actually covers. Runs on a **50" portrait LED** and on **phones**.

**Stack:** Vite 8 · React 19 · TypeScript · Motion (animations) · self-hosted Barlow font. No backend: game reports go to a Google Sheet.

**Images:** `public/assets` holds the original artwork (`1.webp`–`7.webp`, button PNGs), served unchanged at every screen size.

## Run

```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN, for testing on a phone)
npm run build      # static site in dist/; host it on any web server or CDN
npm run preview    # serve the production build locally
npm run nutrients  # re-import data/pleaae_refer_this_sheet.xlsx into the app
npm test           # nutrient data + scoring regression tests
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


## Game report (Google Sheet)

Every finished game is saved on the device and sent to a Google Sheet: date and time, device, pet name, pet type,
breed, both ingredients, the guess, the score and the missing nutrients. A **Summary** tab totals it by pet type,
device, bowl and day.

- **Setup (once):** follow [`apps-script/README.md`](apps-script/README.md), then paste the Web app URL into `SHEET_URL`
  in `src/lib/report.ts`. Until then games are only saved on the device.
- **Offline:** games wait on the device and are sent when it is back online; re-sends never duplicate a row.
- **On-device backup:** open the app with `?report=1` to see this device's games and download them as CSV.

## How it scales

The art is 9:16. The stage is the largest 9:16 box that fits the screen. Every overlay is positioned in
"reference pixels" of the 1449×2576 mockup (`--u` in `src/styles.css`, `at()` in `src/lib/layout.ts`), so it
stays aligned with the artwork at 1080×1920, 2160×3840 or on a phone. Extra space on taller phones is filled
with the screen's own background colour.

## Scoring

Each picked ingredient is **50 g**, so the 2-ingredient bowl is 100 g. For each AAFCO row of the chosen pet:

```
bowl value  = (ingredient 1 value + ingredient 2 value) × 50 / 100     (per 100 g DM, same unit as the minimum)
has it?     = bowl value >= minimum
bowl score  = number of rows that pass
```

- **Source:** the client workbook `data/pleaae_refer_this_sheet.xlsx`, tab **"Reference table"**. It gives the
  AAFCO minimums (Puppy / Dog / Kitten / Cat) and every ingredient's value per 100 g DM, in the same unit per row, so no unit
  conversion is needed. To update, replace the workbook and run `npm run nutrients`. That regenerates
  `src/data/sheet.generated.ts`; never edit it by hand.
- **Which rows count:** the rows the sheet marks orange ("ignore": Crude Protein, Crude Fat, Met+Cys, Phe+Tyr, Ca:P) are not
  imported. A minimum of "Not Req." / "See …" is not counted for that pet (Taurine, ARA, Vitamin K, Biotin and retinol
  are cat-only; dogs use total Vitamin A in RAE; adults have no ALA / EPA+DHA minimum). Result: Puppy **36**, Dog **34**,
  Kitten **40**, Cat **38**. The sheet gives minimums only, so there are no maximums.
- **Fish tile** = *Oil Sardine* (the fish in both the dog and the cat recipe ranges). To use Rohu or White Pomfret, change `COLUMNS` in
  `scripts/import-nutrients.mjs` and re-run. The oils in the sheet have no tile and are not used.
- `PORTION_G` in `src/data/ingredients.ts` sets the grams per ingredient (also shown as "(50 Gms)" over the Screen 4 artwork).
- `src/lib/score.ts`: the calculation above. The full working is printed to the browser console on the result screen.

## Testing

`npm test` checks the imported data and the scoring: nutrient counts per pet, cat-only / growth-only nutrients, every
ingredient value, the worked examples given to the client, known bowl scores, every ingredient pair (order, range,
bowl value = (a + b) × 0.5) and the ingredient-picking rules. After importing a new client sheet, run it and update
the expected numbers in `tests/scoring.test.ts` once they are checked.

Landscape phones see a "rotate your phone" screen (the 9:16 game would be too small to tap); desktops and the
portrait kiosk never do.

Dev QA shortcut: `http://localhost:5173/?step=7&pet=kitten` jumps to any screen with sample data (dev builds only).
