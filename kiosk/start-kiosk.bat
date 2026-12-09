@echo off
REM ------------------------------------------------------------------------
REM  Royal Canin - Build A Bowl : launch on the 50" portrait LED
REM  1. Set the display to Portrait in Windows Display settings
REM     (1080 x 1920 or 2160 x 3840).
REM  2. Set APP_URL to where the built app (dist/) is hosted.
REM     To serve it from this PC instead:  npm run preview   (port 4173)
REM ------------------------------------------------------------------------
set APP_URL=http://localhost:4173/?kiosk=1

set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist %CHROME% set CHROME="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"

start "" %CHROME% --kiosk %APP_URL% ^
  --user-data-dir="%LOCALAPPDATA%\RoyalCaninKiosk" ^
  --disable-pinch --overscroll-history-navigation=0 ^
  --noerrdialogs --disable-session-crashed-bubble --disable-infobars ^
  --no-first-run --disable-translate --autoplay-policy=no-user-gesture-required
