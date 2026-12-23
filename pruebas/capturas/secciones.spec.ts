import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { crearDedos, cuadro, elegidas, enPlano, escala, mesa, pasos, puntoDe } from './plano';

const t = textos.seccion;
const seccion = (page: Page, codigo: string) => page.evaluate((codigo) => {
  const { objetos } = window.prueba.almacen.getState().documento;
  const s = Object.values(objetos).find((o) => o.codigo === codigo);
  if (s?.clase !== 'sector') throw new Error(`Falta ${codigo}`);
  return { ...s, hijos: Object.values(objetos).filter((o) => o.padre === s.id).map((o) => o.codigo) };
}, codigo);
const agregar = async (page: Page, nombre: string) => {
  await page.getByRole('tab', { name: textos.pestanas.agregar }).click();
  await page.getByRole('button', { name: new RegExp(`^${nombre}`) }).click();
};
const arrastrar = async (page: Page, desde: { x: number; y: number }, hasta: { x: number; y: number }) => {
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(hasta.x, hasta.y, { steps: 4 });
  await page.mouse.up();
  await cuadro(page);
};

/** Dos zonas de pie a los lados y mesas VIP al frente, como el plano que mandó el dueño. */
test('el plano de referencia se arma, se ve en 3D y todo se puede cambiar', async ({ page }) => {
  const errores = await enPlano(page);
  await agregar(page, t.nuevas.mesas);
  await agregar(page, t.nuevas.pie);
  await agregar(page, t.nuevas.pie);
  await agregar(page, t.nuevas.butacas);
  // Sin encimarse entre ellas ni con las mesas que ya estaban
  await cuadro(page);
  expect(await page.locator('.capa-plano .problema').count()).toBe(0);
  await page.evaluate(() => {
    const { almacen } = window.prueba;
    const { documento, mover, cambiarForma, cambiarSector, cambiarPadre } = almacen.getState();
    const de = (codigo: string) => Object.values(documento.objetos).find((o) => o.codigo === codigo)?.id ?? '';
    mover([
      { id: de('VIP-A'), x: -1.5, z: 4.5 }, { id: de('PIE-A'), x: -14, z: -4 },
      { id: de('PIE-B'), x: 14, z: -4 }, { id: de('BUT-A'), x: 0, z: -10.2, giro: 0 },
    ]);
    cambiarPadre(['M-1', 'M-2', 'M-3'].map(de), de('VIP-A'));
    cambiarForma(de('VIP-A'), { forma: { t: 'rect', ancho: 14, fondo: 5 }, corrido: { x: 0, z: 0 } });
    const balcon = [{ x: -5, z: -6 }, { x: 5, z: -6 }, { x: 5, z: 0 }, { x: 0, z: 0 }, { x: -5, z: 6 }];
    cambiarForma(de('PIE-A'), { forma: { t: 'libre', puntos: balcon }, corrido: { x: 0, z: 0 } });
    cambiarForma(de('PIE-B'), { forma: { t: 'libre', puntos: balcon.map((p) => ({ x: -p.x, z: p.z })).reverse() }, corrido: { x: 0, z: 0 } });
    cambiarSector(de('PIE-A'), { elevacion: 0.8, borde: { tipo: 'baranda', lados: 'todos', entradas: [] } });
    cambiarSector(de('VIP-A'), { borde: { tipo: 'valla', lados: [0, 1, 3], entradas: [{ lado: 1, en: 1.5, ancho: 1.5 }] } });
    cambiarForma(de('BUT-A'), { forma: { t: 'arco', radioInt: 20, radioExt: 25, desde: -30, hasta: 30 }, corrido: { x: 0, z: 0 } });
    window.prueba.sesion.getState().elegir([de('PIE-A')]);
  });
  await cuadro(page);
  expect(await page.locator('.capa-plano .problema').count()).toBe(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/secciones-plano.png' });
  await page.evaluate(() => { window.prueba.sesion.getState().elegir([]); });
  await page.getByRole('radio', { name: textos.vistas.tres }).click();
  await cuadro(page, 2);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/secciones-3d.png' });
  expect(errores).toEqual([]);
});

test.describe('en pequeño', () => {
  test.use({ viewport: { width: 1024, height: 520 } });

  test('entrar, meter, sacar y mover con todo adentro', async ({ page }) => {
    const errores = await enPlano(page);
    await agregar(page, t.nuevas.mesas);
    const { id } = await seccion(page, 'VIP-A');
    await page.evaluate((id) => { window.prueba.almacen.getState().mover([{ id, x: -3.5, z: 4.5 }]); }, id);
    await cuadro(page);
    // Dos mesas están encima: un botón las mete
    await page.getByRole('button', { name: t.meter(2) }).click();
    expect((await seccion(page, 'VIP-A')).hijos).toHaveLength(2);
    const antes = await pasos(page);

    // Tocar una mesa de la sección elige la sección, y arrastrarla lleva todo
    const enTerreno = (codigo: string) => page.evaluate((codigo) => {
      const { objetos } = window.prueba.almacen.getState().documento;
      const o = Object.values(objetos).find((m) => m.codigo === codigo);
      const p = objetos[o?.padre ?? ''];
      return { x: (o?.x ?? 0) + (p?.x ?? 0), z: (o?.z ?? 0) + (p?.z ?? 0) };
    }, codigo);
    const [codigo = ''] = (await seccion(page, 'VIP-A')).hijos;
    const m = await enTerreno(codigo);
    const p = await puntoDe(page, m.x, m.z);
    await page.mouse.click(p.x, p.y);
    expect(await elegidas(page)).toEqual(['Mesas VIP A']);
    await page.waitForTimeout(450);
    await arrastrar(page, p, await puntoDe(page, m.x - 4, m.z + 3));
    const movida = await enTerreno(codigo);
    expect(movida.x).toBeCloseTo(m.x - 4, 0);
    expect(movida.z).toBeCloseTo(m.z + 3, 0);
    expect(await pasos(page)).toBe(antes + 1);

    // Doble clic entra; ahí la mesa se mueve sola, y afuera queda suelta en su lugar
    const q = await puntoDe(page, movida.x, movida.z);
    await page.mouse.dblclick(q.x, q.y);
    expect(await elegidas(page)).toHaveLength(1);
    await cuadro(page);
    await expect(page.locator('.capa-plano .dentro')).toHaveCount(1);
    await arrastrar(page, q, await puntoDe(page, 14, 11));
    expect((await seccion(page, 'VIP-A')).hijos).toHaveLength(1);
    expect(await pasos(page)).toBe(antes + 2);
    await page.keyboard.press('Control+z');
    expect((await seccion(page, 'VIP-A')).hijos).toHaveLength(2);

    // Eliminarla pregunta por las mesas
    await page.evaluate((id) => { window.prueba.sesion.getState().elegir([id]); }, id);
    await page.keyboard.press('Delete');
    await page.getByRole('button', { name: t.dejarMesas }).click();
    expect(await page.evaluate(() => window.prueba.almacen.getState().documento.orden.length)).toBe(4);
    expect(errores).toEqual([]);
  });

  test('forma, esquinas, cinta y entradas desde el panel y el plano', async ({ page }) => {
    const errores = await enPlano(page);
    await agregar(page, t.nuevas.pie);
    await cuadro(page);
    const inicial = await seccion(page, 'PIE-A');
    expect(inicial.borde).toMatchObject({ tipo: 'cinta', lados: 'todos' });

    // Estirar del lado derecho
    const { m } = await escala(page);
    const orilla = await puntoDe(page, inicial.x + 4, inicial.z);
    await arrastrar(page, orilla, { x: orilla.x + 2 * m, y: orilla.y });
    expect((await seccion(page, 'PIE-A')).contorno).toEqual({ t: 'rect', ancho: 10, fondo: 8 });

    // Libre: el punto medio del fondo crea una esquina, y la entrada sigue al frente
    await page.getByRole('radio', { name: t.formas.libre, exact: true }).click();
    await cuadro(page);
    const s = await seccion(page, 'PIE-A');
    const medio = await puntoDe(page, s.x, s.z - 4);
    await arrastrar(page, medio, { x: medio.x, y: medio.y + 2 * m });
    const libre = await seccion(page, 'PIE-A');
    expect(libre.contorno.t === 'libre' && libre.contorno.puntos.length).toBe(5);
    expect(libre.borde?.entradas).toHaveLength(1);
    expect(libre.borde?.entradas[0]?.lado).toBe(3);
    await page.getByRole('button', { name: textos.terreno.quitarEsquina }).click();
    const cuatro = await seccion(page, 'PIE-A');
    expect(cuatro.contorno.t === 'libre' && cuatro.contorno.puntos.length).toBe(4);

    await page.getByRole('radio', { name: t.formas.arco, exact: true }).click();
    await page.getByRole('radio', { name: t.bordes.valla, exact: true }).click();
    await page.getByRole('switch', { name: t.ladosArco[2] }).click();
    await page.getByRole('button', { name: t.agregarEntrada }).click();
    await page.getByRole('radio', { name: t.colores.rosa, exact: true }).click();
    const arco = await seccion(page, 'PIE-A');
    expect(arco.contorno.t).toBe('arco');
    expect(arco.borde).toMatchObject({ tipo: 'valla', lados: [0, 1, 3] });
    expect(arco.borde?.entradas).toHaveLength(2);
    await cuadro(page);
    // Girar, dos ángulos y dos radios
    expect(await page.locator('.capa-plano .control').count()).toBe(5);
    expect(errores).toEqual([]);
  });
});

test.describe('con el dedo', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

  test('doble toque entra a la sección y dos dedos siguen moviendo el plano', async ({ page }) => {
    const errores = await enPlano(page);
    await page.evaluate(() => {
      const { agregarSector, documento } = window.prueba.almacen.getState();
      const id = agregarSector({ nombre: 'VIP', x: 2.5, z: 4.5, color: '#8b5cf6', contorno: { t: 'circulo', radio: 3 }, contenido: null });
      window.prueba.almacen.getState().cambiarPadre([documento.orden[1] ?? ''], id);
    });
    await cuadro(page);
    const { id } = await mesa(page, 1);
    const p = await puntoDe(page, 2.5, 4.5);
    const dedos = await crearDedos(page);
    const tocar = async () => {
      await dedos('touchStart', [p]);
      await dedos('touchEnd', []);
    };
    await tocar();
    expect(await elegidas(page)).toEqual(['VIP']);
    await tocar();
    expect(await page.evaluate(() => window.prueba.sesion.getState().seleccion)).toEqual([id]);
    expect(errores).toEqual([]);
  });
});
