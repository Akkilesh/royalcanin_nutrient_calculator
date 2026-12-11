# Game report: Google Sheet setup

Every finished game adds one row to a Google Sheet: date and time, device, pet name, pet type, breed, the two
ingredients, the guess, the score, and the missing nutrients. A **Summary** tab shows totals, results by pet type
and device, the most popular bowls, and games per day.

Setup takes about 5 minutes and only has to be done once.

## 1. Create the sheet

1. Go to [sheets.new](https://sheets.new) with the Google account that should own the report.
2. Name it, e.g. **Build A Bowl – Game report**.
3. Set **File → Settings → Time zone** to **(GMT+05:30) India Standard Time**, so game times show in local time.

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script**.
2. Delete everything in `Code.gs` and paste in the whole of [`Code.gs`](Code.gs) from this folder. Press **Save**.
3. In the function list at the top, pick **setup** and press **Run**.
4. Google asks for permission: choose your account → **Advanced** → **Go to (project name)** → **Allow**.
   (The warning appears because you wrote the script yourself. It only gets access to this sheet.)
5. Back in the sheet you should now see two tabs: **Plays** and **Summary**.

## 3. Publish it as a Web app

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. Optional check: open that URL in a browser. It should show `{"ok":true,"service":"Build A Bowl report","games":0}`.

## 4. Connect the game

Paste the URL into `SHEET_URL` in [`src/lib/report.ts`](../src/lib/report.ts):

```ts
const SHEET_URL = 'https://script.google.com/macros/s/XXXXXXXX/exec';
```

Then build and deploy the app as usual. Play one game to the result screen; a row appears in **Plays** within a
few seconds.

## Sharing with the client

Use the sheet's **Share** button to give the client **Viewer** access (or Editor if they want to add their own
charts). They can use **File → Download → Microsoft Excel** at any time.

## Good to know

- **Offline:** games are saved on the device first and sent when it is back online, so a Wi-Fi drop loses nothing.
  Re-sends never create duplicate rows.
- **On-device backup:** open the game with `?report=1` (e.g. `http://localhost:4173/?report=1` on the kiosk) to
  see the games saved on that device, whether each one reached the sheet, and download them as CSV.
- **Changing the script later:** after editing `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) →
  Version: New version → Deploy**. This keeps the same URL. A *New deployment* would create a new URL,
  which would then have to go into the app again.
- **Rebuild the Summary tab:** run **setup** again. It never touches the Plays tab's rows.
- The Web app URL is visible to anyone who inspects the game in a browser, so someone could in theory send fake
  rows. The script only accepts the expected fields and stores them as plain text.
