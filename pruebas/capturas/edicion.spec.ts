import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';

/** Abre en el plano, ya quieto. */
async function enPlano(page: Page) {
  const errores = await abrir(page);
  await page.getByRole('radio', { name: textos.vistas.plano }).click();
  await cuadro(page, 2);
  return errores;
}
const cuadro = (page: Page, dt = 0.05) =>
  page.evaluate((dt) => {
    window.prueba.motor.cuadro(dt);
    window.prueba.motor.cuadro(0.05);
    // Espera a que termine de dibujar: sin tarjeta gráfica quedan segundos en cola, y un toque parecería sostenido
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }, dt);
const mesa = (page: Page, n: number) => page.evaluate((n) => {
  const { documento } = window.prueba.almacen.getState();
  const o = Object.values(documento.objetos).find((p) => p.nombre === `Mesa ${String(n)}`);
  if (!o) throw new Error(`Falta la mesa ${String(n)}`);
  return { id: o.id, x: o.x, z: o.z, giro: o.giro };
}, n);
const elegidas = (page: Page) => page.evaluate(() => {
  const { objetos } = window.prueba.almacen.getState().documento;
  return window.prueba.sesion.getState().seleccion.map((id) => objetos[id]?.nombre);
});
const pasos = (page: Page) => page.evaluate(() => {
  let n = 0;
  const a = window.prueba.almacen;
  while (a.getState().puedeDeshacer) { a.getState().deshacer(); n++; }
  for (let i = 0; i < n; i++) a.getState().rehacer();
  return n;
});
/** Dónde se ve un punto del terreno, usando las etiquetas de las medidas del lote (40 × 30 m). */
async function escala(page: Page) {
  return page.evaluate(() => {
    const [ancho, fondo] = [...document.querySelectorAll('.capa-plano .cota')].map((l) => l.getBoundingClientRect());
    if (!ancho || !fondo) throw new Error('Faltan las medidas del terreno');
    return { cx: ancho.x + ancho.width / 2, cy: fondo.y + fondo.height / 2, m: ancho.width / 40 };
  });
}
async function puntoDe(page: Page, x: number, z: number) {
  const { cx, cy, m } = await escala(page);
  return { x: cx + x * m, y: cy + z * m };
}

test.describe('con mouse', () => {
  test('arrastrar es un paso, con imán y guías; Esc lo cancela', async ({ page }) => {
    const errores = await enPlano(page);
    const a = await puntoDe(page, 2.5, 4.5);
    const { m } = await escala(page);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(a.x + 5.1 * m, a.y + 6.1 * m, { steps: 6 });
    await cuadro(page);
    // El documento no cambia hasta soltar
    expect(await mesa(page, 1)).toMatchObject({ x: 2.5, z: 4.5 });
    await page.mouse.up();
    const movida = await mesa(page, 1);
    // Lejos de todo: cae en la cuadrícula
    expect([movida.x, movida.z]).toEqual([7.5, 10.5]);
    expect(await elegidas(page)).toEqual(['Mesa 1']);
    expect(await pasos(page)).toBe(1);

    // De vuelta a la fila de las otras: se alinea y lo muestra
    const b = await puntoDe(page, movida.x, movida.z);
    const fila = await puntoDe(page, movida.x, 4.5);
    await page.mouse.move(b.x, b.y);
    await page.mouse.down();
    await page.mouse.move(fila.x, fila.y + 5, { steps: 6 });
    await cuadro(page);
    expect(await page.locator('.capa-plano .guia').count()).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'capturas/edicion-arrastre.png' });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await mesa(page, 1)).toEqual(movida);
    expect(await pasos(page)).toBe(1);
    expect(errores).toEqual([]);
  });

});

// Sin captura: en pequeño se dibuja mucho más rápido.
test.describe('con mouse, en pequeño', () => {
  test.use({ viewport: { width: 1024, height: 420 } });

  test('el imán atrae a 8 px con cualquier acercamiento', async ({ page }) => {
    await enPlano(page);
    // Solo alineación, sin cuadrícula que la tape: se arrastra a 6 px y a 14 px de la fila.
    const probar = async (pixeles: number) => {
      await page.evaluate(() => {
        const { almacen } = window.prueba;
        const mesas = almacen.getState().documento.orden.slice(1);
        almacen.getState().mover([{ id: mesas[0] ?? '', x: 2.5, z: 7.11 }, { id: mesas[1] ?? '', x: -1.5, z: 4.57 }]);
        almacen.getState().quitar([mesas[2] ?? ''], 'borrar');
      });
      await cuadro(page);
      const desde = await puntoDe(page, 2.5, 7.11);
      const { m } = await escala(page);
      await page.mouse.move(desde.x, desde.y);
      await page.mouse.down();
      await page.mouse.move(desde.x, desde.y - 2.54 * m + pixeles, { steps: 4 });
      await page.mouse.up();
      return (await mesa(page, 1)).z;
    };
    expect(await probar(6)).toBeCloseTo(4.57, 2);
    expect(await probar(14)).not.toBeCloseTo(4.57, 2);
    const lejos = (await escala(page)).m;
    const centro = await puntoDe(page, 0, 5);
    await page.mouse.move(centro.x, centro.y);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -240);
      await cuadro(page);
    }
    await cuadro(page, 0.5);
    expect((await escala(page)).m).toBeGreaterThan(lejos * 1.5);
    expect(await probar(6)).toBeCloseTo(4.57, 2);
    expect(await probar(14)).not.toBeCloseTo(4.57, 2);
  });

  test('recuadro, Shift, teclado, menú y bloqueo', async ({ page }) => {
    const errores = await enPlano(page);
    const [a, b] = [await puntoDe(page, -8, 1.5), await puntoDe(page, 0, 7)];
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up();
    expect((await elegidas(page)).sort()).toEqual(['Mesa 2', 'Mesa 3']);
    await expect(page.getByRole('heading', { name: '2 piezas' })).toBeVisible();

    const m1 = await puntoDe(page, 2.5, 4.5);
    await page.keyboard.down('Shift');
    await page.mouse.click(m1.x, m1.y);
    await page.keyboard.up('Shift');
    expect(await elegidas(page)).toHaveLength(3);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('r');
    expect(await mesa(page, 1)).toMatchObject({ x: 2.75, z: 5.5, giro: 15 });
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    expect(await mesa(page, 1)).toMatchObject({ x: 2.5, z: 4.5, giro: 0 });

    // Clic derecho sobre una que no estaba sola: el menú es para todas
    await cuadro(page);
    await page.mouse.click(m1.x, m1.y, { button: 'right' });
    await page.getByRole('menuitem', { name: textos.editar.bloquear }).click();
    await page.keyboard.press('Escape');
    expect(await elegidas(page)).toEqual([]);
    await page.mouse.move(m1.x, m1.y);
    await page.mouse.down();
    await page.mouse.move(m1.x + 80, m1.y, { steps: 4 });
    await page.mouse.up();
    expect(await mesa(page, 1)).toMatchObject({ x: 2.5, z: 4.5 });

    await page.mouse.click(m1.x, m1.y);
    await page.keyboard.press('Delete');
    await expect(page.getByText(textos.editar.noSeElimina).first()).toBeVisible();
    await page.getByRole('switch', { name: textos.editar.bloqueada }).click();
    await page.mouse.click(m1.x, m1.y);
    await page.keyboard.press('Delete');
    await expect(page.getByText('Mesa 1: eliminada').first()).toBeVisible();
    await page.getByRole('button', { name: textos.base.deshacer }).last().click();
    expect(await mesa(page, 1)).toMatchObject({ x: 2.5 });
    expect(errores).toEqual([]);
  });

  test('traer del catálogo, avisar si queda mal puesta y mover en 3D', async ({ page }) => {
    const errores = await enPlano(page);
    await page.getByRole('tab', { name: textos.pestanas.agregar }).click();
    const fila = await page.getByRole('button', { name: /^Mesa redonda/ }).boundingBox();
    if (!fila) throw new Error('Falta la pieza');
    const destino = await puntoDe(page, 2.5, 5.5);
    await page.mouse.move(fila.x + 60, fila.y + 20);
    await page.mouse.down();
    await page.mouse.move(destino.x, destino.y, { steps: 8 });
    await cuadro(page);
    expect(await page.locator('.capa-plano .problema').count()).toBe(2);
    await page.mouse.up();
    expect(await page.evaluate(() => window.prueba.almacen.getState().documento.orden.length)).toBe(5);
    await page.getByRole('tab', { name: textos.pestanas.editar }).click();
    await expect(page.getByText(textos.editar.encimada('Mesa 1'))).toBeVisible();
    expect(await pasos(page)).toBe(1);
    await page.keyboard.press('Control+z');

    // En 3D solo se arrastra lo que ya estaba elegido; si no, gira la cámara
    await page.getByRole('radio', { name: textos.vistas.tres }).click();
    await cuadro(page, 2);
    const { id } = await mesa(page, 1);
    const enPantalla = async () => {
      await page.evaluate((id) => { window.prueba.sesion.getState().elegir([id]); }, id);
      await cuadro(page);
      const caja = await page.locator('.capa-plano .seleccion').boundingBox();
      if (!caja) throw new Error('No se ve la mesa');
      return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
    };
    const p = await enPantalla();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x - 60, p.y, { steps: 4 });
    await page.mouse.up();
    expect((await mesa(page, 1)).x).not.toBe(2.5);
    expect(errores).toEqual([]);
  });
});

/** Toques reales del navegador, con uno o varios dedos. */
async function crearDedos(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return (type: 'touchStart' | 'touchMove' | 'touchEnd', puntos: { x: number; y: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: puntos.map((p, id) => ({ ...p, id })) });
}

test.describe('con el dedo', () => {
  test.use({ viewport: { width: 600, height: 700 }, hasTouch: true });

  test('un dedo mueve la pieza; dos dedos, el plano', async ({ page }) => {
    const errores = await enPlano(page);
    const dedos = await crearDedos(page);

    const a = await puntoDe(page, 2.5, 4.5);
    const { m } = await escala(page);
    await dedos('touchStart', [a]);
    await dedos('touchMove', [{ x: a.x + 2 * m, y: a.y }]);
    await dedos('touchMove', [{ x: a.x + 4 * m, y: a.y }]);
    await dedos('touchEnd', []);
    const movida = await mesa(page, 1);
    expect(movida.x).toBeCloseTo(6.5, 0);

    // Empieza sobre la mesa y llega otro dedo: la mesa vuelve a su lugar y se mueve el plano
    const b = await puntoDe(page, movida.x, movida.z);
    const otro = { x: b.x - 120, y: b.y };
    const antes = await escala(page);
    const correr = (p: { x: number; y: number }, y: number) => ({ x: p.x, y: p.y + y });
    await dedos('touchStart', [b]);
    await dedos('touchMove', [correr(b, 30)]);
    await dedos('touchStart', [correr(b, 30), otro]);
    for (const y of [20, 40, 60]) {
      await dedos('touchMove', [correr(b, 30 + y), correr(otro, y)]);
      await cuadro(page);
    }
    await dedos('touchEnd', []);
    // La cámara llega con suavizado, en varios cuadros
    for (let i = 0; i < 8; i++) await cuadro(page);
    expect(await mesa(page, 1)).toEqual(movida);
    const despues = await escala(page);
    expect(despues.cy).toBeGreaterThan(antes.cy + 30);
    expect(despues.m).toBeCloseTo(antes.m, 0);

    // Un dedo en un espacio vacío no toca ninguna pieza
    const vacio = await puntoDe(page, -12, 3);
    const lugares = () => page.evaluate(() => JSON.stringify(window.prueba.almacen.getState().documento.objetos));
    const todo = await lugares();
    await dedos('touchStart', [vacio]);
    await dedos('touchMove', [correr(vacio, -20)]);
    await dedos('touchMove', [correr(vacio, -40)]);
    await dedos('touchEnd', []);
    expect(await lugares()).toBe(todo);
    expect(errores).toEqual([]);
  });
});

test.describe('tablet', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

  test('seleccionar varios suma con cada toque; sostener abre el menú', async ({ page }) => {
    const errores = await enPlano(page);
    const dedos = await crearDedos(page);
    await page.getByRole('button', { name: textos.plano.varios }).click();
    for (const x of [2.5, -1.5, -5.5]) {
      const p = await puntoDe(page, x, 4.5);
      await page.touchscreen.tap(p.x, p.y);
    }
    expect((await elegidas(page)).sort()).toEqual(['Mesa 1', 'Mesa 2', 'Mesa 3']);
    await cuadro(page);
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'capturas/edicion-tablet.png' });
    const c = await puntoDe(page, -1.5, 4.5);
    await dedos('touchStart', [c]);
    await expect(page.getByRole('menuitem', { name: textos.editar.duplicar })).toBeVisible();
    await dedos('touchEnd', []);
    await expect(page.getByRole('menuitem', { name: textos.editar.duplicar })).toBeVisible();
    expect(errores).toEqual([]);
  });
});
