import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow/800.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { IS_KIOSK } from './lib/kiosk';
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
