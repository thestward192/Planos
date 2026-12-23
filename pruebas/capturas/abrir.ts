import type { Page } from '@playwright/test';
import type { Evento } from '../../src/estado/evento';
import type { Motor } from '../../src/motor/motor';
import { textos } from '../../src/textos/es';

declare global {
  interface Window {
    /** Solo existe en desarrollo. Ver src/ui/Escena.tsx. */
    prueba: Pick<Evento, 'almacen' | 'sesion'> & { motor: Motor };
  }
}

/** Abre el proyecto de ejemplo con el bucle detenido y junta los errores de la página. */
export async function abrir(page: Page): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });
  await page.goto('/?quieto');
  await page.getByRole('button', { name: textos.proyectos.verEjemplo }).click();
  await page.waitForFunction(() => 'prueba' in window);
  return errores;
}
