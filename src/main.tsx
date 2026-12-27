import { createRoot } from 'react-dom/client';
import '@fontsource/bebas-neue/400.css';
import '@fontsource/rajdhani/400.css';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import './index.css';
import App from './App';
import { installDevBridge } from './game/devBridge';
import { initInput } from './game/input';

async function boot() {
  initInput();
  installDevBridge();
  // Canvas textures (neon signs, gates) are painted with these fonts, so make
  // sure they are ready before the first frame is built. Failures fall back to
  // system fonts without blocking the game.
  try {
    await Promise.all([
      document.fonts.load('400 64px "Bebas Neue"'),
      document.fonts.load('600 24px "Rajdhani"'),
      document.fonts.load('700 24px "Rajdhani"'),
    ]);
  } catch {
    /* fall back to system fonts */
  }
  const rootEl = document.getElementById('root');
  if (!rootEl) throw new Error('Root element #root was not found');
  createRoot(rootEl).render(<App />);
}

void boot();
