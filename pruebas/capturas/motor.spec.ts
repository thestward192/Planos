import { expect, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';

// Aquí no importa cómo se ve: en pequeño se dibuja mucho más rápido.
test.use({ viewport: { width: 480, height: 320 } });

test('mover no reconstruye; cambiar una medida rehace solo esa pieza', async ({ page }) => {
  const errores = await abrir(page);
  const r = await page.evaluate(() => {
    const { motor, almacen } = window.prueba;
    const { documento, mover, cambiarPieza, duplicar, quitar, deshacer, rehacer } = almacen.getState();
    const [escenario = '', mesa = ''] = documento.orden;
    const contar = (accion: () => void) => {
      const antes = motor.informe().construidas;
      accion();
      return motor.informe().construidas - antes;
    };
    motor.cuadro(0.05);
    const memoria = motor.informe().memoria;
    const cuentas = {
      mover: contar(() => { mover([{ id: mesa, x: 6, giro: 40 }, { id: escenario, z: -9 }]); }),
      deshacer: contar(deshacer),
      rehacer: contar(rehacer),
      medida: contar(() => { cambiarPieza(mesa, { medidas: { diametro: 2 } }); }),
      escenario: contar(() => { cambiarPieza(escenario, { medidas: { ancho: 10 } }); }),
      bloquear: contar(() => { cambiarPieza(mesa, { bloqueado: true }); }),
    };
    cambiarPieza(escenario, { medidas: { ancho: 12 } });
    motor.cuadro(0.05);
    const base = motor.informe().memoria;
    for (let i = 0; i < 3; i++) {
      const copias = duplicar([escenario, mesa]);
      motor.cuadro(0.05);
      quitar(copias, 'borrar');
    }
    motor.cuadro(0.05);
    return { cuentas, memoria, base, final: motor.informe().memoria, llamadas: motor.contarLlamadas() };
  });
  expect(r.cuentas).toEqual({ mover: 0, deshacer: 0, rehacer: 0, medida: 1, escenario: 1, bloquear: 0 });
  expect(r.final).toEqual(r.base);
  expect(r.llamadas).toBeLessThan(200);
  expect(errores).toEqual([]);
});

test('las cuatro vistas responden a sus botones y se camina con el teclado', async ({ page }) => {
  const errores = await abrir(page);
  const camara = () =>
    page.evaluate(() => {
      const { motor } = window.prueba;
      motor.cuadro(0.7);
      motor.cuadro(2);
      return { vista: motor.vista(), lugar: motor.informe().camara };
    });
  const tocar = (nombre: string) => page.getByRole('radio', { name: nombre, exact: true }).click();

  await tocar(textos.vistas.plano);
  const plano = await camara();
  expect(plano.vista).toBe('plano');
  expect(plano.lugar[1]).toBeGreaterThan(100);

  await tocar(textos.vistas.sentarse);
  const silla = await camara();
  expect(silla.lugar[1]).toBeCloseTo(1.22);
  await page.getByRole('button', { name: textos.vistas.otraSilla }).click();
  expect((await camara()).lugar).not.toEqual(silla.lugar);

  await tocar(textos.vistas.caminar);
  const antes = await camara();
  expect(antes.lugar[1]).toBeCloseTo(1.7);
  await page.keyboard.down('ArrowUp');
  const despues = await page.evaluate(() => {
    const { motor } = window.prueba;
    for (let i = 0; i < 12; i++) motor.cuadro(0.5);
    return motor.informe().camara;
  });
  await page.keyboard.up('ArrowUp');
  const [x = 0, , z = 0] = despues;
  expect(z).toBeLessThan((antes.lugar[2] ?? 0) - 2);
  // Choca con las mesas y con la tarima en vez de atravesarlas
  for (const mesa of [2.5, -1.5, -5.5]) expect(Math.hypot(x - mesa, z - 4.5)).toBeGreaterThan(1.49);
  expect(z).toBeGreaterThan(-2.61);

  await tocar(textos.vistas.tres);
  expect((await camara()).vista).toBe('tres');
  expect(errores).toEqual([]);
});
