import type { Page } from '@playwright/test';
import type { almacenDeEjemplo } from '../../src/estado/ejemplo';
import type { Motor } from '../../src/motor/motor';

declare global {
  interface Window {
    /** Solo existe en desarrollo. Ver src/ui/Escena.tsx. */
    prueba: { motor: Motor; almacen: ReturnType<typeof almacenDeEjemplo> };
  }
}

/** Abre la app con el bucle detenido y junta los errores de la página. */
export async function abrir(page: Page): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });
  await page.goto('/?quieto');
  await page.waitForFunction(() => 'prueba' in window);
  return errores;
}
