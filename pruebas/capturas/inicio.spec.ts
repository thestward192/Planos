import { expect, test } from '@playwright/test';
import { textos } from '../../src/textos/es';

test('la página abre sin errores', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  await page.goto('/');
  await expect(page).toHaveTitle(textos.nombreApp);
  await expect(page.getByRole('heading', { name: textos.nombreApp })).toBeVisible();
  await page.screenshot({ path: 'capturas/inicio.png' });
  expect(errores).toEqual([]);
});
