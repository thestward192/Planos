import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { textos } from './src/textos/es.ts';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'titulo-desde-textos',
      transformIndexHtml: () => [{ tag: 'title', children: textos.nombreApp, injectTo: 'head' }],
    },
  ],
  // Sin esto, Vite también revisa referencia/index.html (el prototipo).
  optimizeDeps: { entries: ['index.html'] },
  test: { include: ['src/**/*.test.ts'] },
});
