import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow/800.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { IS_KIOSK } from './lib/kiosk';
import { startReportSync } from './lib/report';
import { ReportPage } from './screens/ReportPage';
import './styles.css';

// Load the font weights now, so typed text and results never flash in a fallback font.
for (const w of [500, 600, 700, 800]) document.fonts?.load(`${w} 40px Barlow`).catch(() => {});

if (IS_KIOSK) {
  document.documentElement.classList.add('kiosk');
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  // Go fullscreen on the first touch if the browser was not launched with --kiosk.
  const goFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  };
  window.addEventListener('pointerdown', goFullscreen, { once: true });
}

// Send any games saved while offline to the Google Sheet, and keep retrying in the background.
startReportSync();

// ?report=1 opens the hidden report of the games saved on this device.
const showReport = new URLSearchParams(location.search).has('report');
if (showReport) document.documentElement.classList.add('report');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showReport ? <ReportPage /> : <App />}
  </StrictMode>,
);
