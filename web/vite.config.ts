import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { nexaPlugin } from './plugins/nexa.ts';

const environment = process.env.VITE_ENV === 'live' ? 'live' : 'test';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [
    nexaPlugin({
      environment,
      apiUrl: process.env.VITE_API_URL || '',
      indexable: environment === 'live' && process.env.VITE_INDEXABLE === 'true',
    }),
    react(),
  ],
  build: {
    // Las fuentes e imágenes van como archivos: la CSP no necesita excepciones.
    assetsInlineLimit: 0,
  },
});
