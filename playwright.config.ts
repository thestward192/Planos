import { defineConfig } from '@playwright/test';

const url = 'http://localhost:5199';

export default defineConfig({
  testDir: 'pruebas/capturas',
  fullyParallel: true,
  timeout: 60_000,
  use: {
    baseURL: url,
    viewport: { width: 1100, height: 720 },
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
      // Donde ya hay un navegador instalado y no se puede bajar el de Playwright
      ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }),
    },
  },
  webServer: { command: 'npm run dev -- --port 5199 --strictPort', url },
});
