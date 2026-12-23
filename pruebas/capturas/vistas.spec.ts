import { expect, test } from '@playwright/test';
import type { Vista } from '../../src/motor/poses';
import { abrir } from './abrir';

const CAPTURAS: { nombre: string; vista: Vista; hora: number }[] = [
  { nombre: 'plano', vista: 'plano', hora: 21 },
  { nombre: '3d-noche', vista: 'tres', hora: 21 },
  { nombre: '3d-dia', vista: 'tres', hora: 12 },
  { nombre: 'caminar', vista: 'caminar', hora: 21 },
  { nombre: 'desde-la-silla', vista: 'sentarse', hora: 21 },
];

/** Para comparar a ojo con referencia/capturas/. */
test('capturas de las cinco vistas', async ({ page }) => {
  const errores = await abrir(page);
  for (const { nombre, vista, hora } of CAPTURAS) {
    await page.evaluate(({ vista, hora }) => {
      const { motor, almacen } = window.prueba;
      const { documento, cambiarDocumento } = almacen.getState();
      cambiarDocumento({ ambiente: { ...documento.ambiente, hora } });
      // El mismo espacio que tapaba el panel del prototipo
      motor.fijarMargenes({ izquierda: 0, derecha: 308, abajo: 0 });
      motor.seleccionar(documento.orden[vista === 'plano' || vista === 'sentarse' ? 3 : 1] ?? null);
      motor.irA(vista, true);
      motor.cuadro(0.25);
      motor.cuadro(0.05);
    }, { vista, hora });
    await page.screenshot({ path: `capturas/${nombre}.png` });
  }
  expect(errores).toEqual([]);
});
