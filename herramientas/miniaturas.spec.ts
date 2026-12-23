import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { CATALOGO } from '../src/catalogo/indice';

const LADO = 192;

for (const tipo of CATALOGO.keys()) {
  test(tipo, async ({ page }) => {
    await page.goto('/');
    const imagen = await page.evaluate(async ([tipo, lado]) => {
      const ruta = '/src/motor/foto.ts';
      const { fotografiar } = (await import(ruta)) as typeof import('../src/motor/foto');
      return fotografiar({ ancho: lado, alto: lado, piezas: [{ tipo }] });
    }, [tipo, LADO] as const);
    expect(imagen).toMatch(/^data:image\/webp/);
    await writeFile(`public/miniaturas/${tipo}.webp`, Buffer.from(imagen.split(',')[1] ?? '', 'base64'));
  });
}
