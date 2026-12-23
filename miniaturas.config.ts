import { defineConfig } from '@playwright/test';
import capturas from './playwright.config';

/** `npm run miniaturas`: hace la imagen de cada pieza del catálogo. */
export default defineConfig({ ...capturas, testDir: 'herramientas' });
