import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // Rapier ships its physics engine as inline WebAssembly, so the game
    // bundle is naturally chunky. Keep the warning threshold realistic.
    chunkSizeWarningLimit: 4000,
  },
});
