import { expect, test } from '@playwright/test';
import { textos } from '../../src/textos/es';

// En pequeño: aquí solo importa que abra, y el bucle real compite con las otras pruebas.
test.use({ viewport: { width: 480, height: 320 } });

test('la página abre sin errores y el bucle dibuja', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  await page.goto('/');
  await expect(page).toHaveTitle(textos.nombreApp);
  await page.getByRole('button', { name: textos.proyectos.verEjemplo }).click();
  await expect(page.getByRole('radio', { name: textos.vistas.caminar })).toBeVisible({ timeout: 30_000 });
  expect(errores).toEqual([]);
});
