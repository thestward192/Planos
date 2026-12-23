import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { cuadro, elegidas, enPlano, escala, pasos, puntoDe } from './plano';

const t = textos.llenado;
const s = textos.seccion;

/** Sección de mesas de 20 × 10 m delante del escenario, sin las mesas del ejemplo. */
const conSeccion = async (page: Page) => {
  await page.evaluate(() => {
    const { almacen } = window.prueba;
    const { documento, quitar } = almacen.getState();
    quitar(documento.orden.slice(1), 'borrar');
  });
  await page.getByRole('tab', { name: textos.pestanas.agregar }).click();
  await page.getByRole('button', { name: new RegExp(`^${s.nuevas.mesas}`) }).click();
  await page.evaluate(() => {
    const { almacen, sesion } = window.prueba;
    const [id = ''] = sesion.getState().seleccion;
    almacen.getState().cambiarForma(id, { forma: { t: 'rect', ancho: 20, fondo: 10 }, corrido: { x: 0, z: 0 } });
    almacen.getState().mover([{ id, x: 0, z: 6 }]);
    almacen.getState().abrir(almacen.getState().documento);
  });
  await cuadro(page);
};
const mesas = (page: Page) => page.evaluate(() => {
  const { objetos } = window.prueba.almacen.getState().documento;
  return Object.values(objetos).flatMap((o) => (o.clase === 'pieza' && o.padre !== null ? [{ codigo: o.codigo, x: o.x, z: o.z }] : []));
});
const hay = (page: Page, n: number) => expect(page.getByText(t.entraron(n), { exact: true })).toBeVisible();

test('una sección en curva se llena y se ve en plano y en 3D', async ({ page }) => {
  const errores = await enPlano(page);
  await conSeccion(page);
  await page.evaluate(() => {
    const { almacen, sesion } = window.prueba;
    const [id = ''] = sesion.getState().seleccion;
    almacen.getState().cambiarForma(id, { forma: { t: 'arco', radioInt: 9, radioExt: 22, desde: -42, hasta: 42 }, corrido: { x: 0, z: -13.5 } });
  });
  await page.getByRole('button', { name: t.llenar }).click();
  await page.getByRole('radio', { name: t.patrones.curva }).click();
  await page.getByRole('switch', { name: t.orientar }).click();
  await cuadro(page);
  expect((await mesas(page)).length).toBeGreaterThan(8);
  expect(await page.locator('.capa-plano .problema').count()).toBe(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/llenado-plano.png' });
  await page.evaluate(() => { window.prueba.sesion.getState().elegir([]); });
  await page.getByRole('radio', { name: textos.vistas.tres }).click();
  await cuadro(page, 2);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/llenado-3d.png' });
  expect(errores).toEqual([]);
});

test.describe('en pequeño', () => {
  test.use({ viewport: { width: 1024, height: 520 } });

  test('panel: llenar, cantidad de más, diseño, tocar una y volver a acomodar', async ({ page }) => {
    const errores = await enPlano(page);
    await conSeccion(page);
    await page.getByRole('button', { name: t.llenar }).click();
    // 4 × 2 con cordón; sin cordón y sin margen, 5 × 2
    await hay(page, 8);
    await page.getByRole('button', { name: new RegExp(t.diseno) }).click();
    await page.getByRole('switch', { name: 'Cordón' }).click();
    await page.getByRole('textbox', { name: `${t.margen} (m)` }).fill('0');
    await page.keyboard.press('Enter');
    await hay(page, 10);

    await page.getByRole('switch', { name: t.maxima }).click();
    const cantidad = page.getByRole('group', { name: t.cantidad }).getByRole('textbox');
    await cantidad.fill('40');
    await page.keyboard.press('Enter');
    await expect(page.getByText(t.noEntran(40, 10))).toBeVisible();
    await cantidad.fill('7');
    await page.keyboard.press('Enter');
    await hay(page, 7);
    expect((await mesas(page)).map((m) => m.codigo).sort()).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `VIP-A/M${String(n)}`));

    // Tocar una mesa: entra a la sección, y al moverla queda fija
    await cuadro(page);
    const [primera] = await mesas(page);
    const p = await puntoDe(page, primera?.x ?? 0, 6 + (primera?.z ?? 0));
    await page.mouse.dblclick(p.x, p.y);
    expect(await elegidas(page)).toEqual(['Mesa 1']);
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: `${s.nuevas.mesas} A` }).click();
    await expect(page.getByText(t.tocadas(1))).toBeVisible();
    await page.getByRole('button', { name: t.acomodar }).click();
    await expect(page.getByText(t.tocadas(1))).toBeHidden();
    expect((await mesas(page))[0]).toEqual(primera);

    // Cambiar de tipo pregunta por las mesas, y se deshace de una vez
    const antes = await pasos(page);
    await page.getByRole('radio', { name: s.tipos.pie, exact: true }).click();
    await page.getByRole('button', { name: s.quitarMesas }).click();
    expect(await mesas(page)).toHaveLength(0);
    expect(await pasos(page)).toBe(antes + 1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.keyboard.press('Control+z');
    expect(await mesas(page)).toHaveLength(7);
    expect(errores).toEqual([]);
  });

  test('al estirar la sección las mesas se acomodan en vivo; Esc lo cancela', async ({ page }) => {
    const errores = await enPlano(page);
    await conSeccion(page);
    await page.getByRole('button', { name: t.llenar }).click();
    await hay(page, 8);
    await cuadro(page);
    const antes = await pasos(page);
    const { m } = await escala(page);
    const orilla = await puntoDe(page, 10, 6);
    const etiquetas = () => page.locator('.capa-plano span').filter({ hasText: /^(Mesa )?\d+$/ }).count();
    const angosta = async () => {
      await page.mouse.move(orilla.x, orilla.y);
      await page.mouse.down();
      await page.mouse.move(orilla.x - 9 * m, orilla.y, { steps: 5 });
      await cuadro(page);
    };
    await angosta();
    expect(await etiquetas()).toBe(4);
    expect(await mesas(page)).toHaveLength(8);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await cuadro(page);
    expect(await etiquetas()).toBe(8);
    expect(await pasos(page)).toBe(antes);
    await angosta();
    await page.mouse.up();
    expect(await mesas(page)).toHaveLength(4);
    expect(await pasos(page)).toBe(antes + 1);
    expect(errores).toEqual([]);
  });

  test('con 200 mesas las llamadas de dibujo no se disparan', async ({ page }) => {
    const errores = await enPlano(page);
    await conSeccion(page);
    const r = await page.evaluate(() => {
      const { almacen, sesion, motor } = window.prueba;
      const [id = ''] = sesion.getState().seleccion;
      const pocas = motor.contarLlamadas();
      const { documento, cambiarDocumento, cambiarForma, cambiarSector, mover } = almacen.getState();
      cambiarDocumento({ terreno: { ...documento.terreno, contorno: [{ x: -40, z: -30 }, { x: 40, z: -30 }, { x: 40, z: 60 }, { x: -40, z: 60 }] } });
      cambiarForma(id, { forma: { t: 'rect', ancho: 78, fondo: 56 }, corrido: { x: 0, z: 0 } });
      mover([{ id, x: 0, z: 27 }]);
      const sector = almacen.getState().documento.objetos[id];
      if (sector?.clase !== 'sector' || sector.contenido?.t !== 'mesas') throw new Error('Sin sección');
      const contenido = { ...sector.contenido, automatico: true, cantidad: 200 };
      const medir = (accion: () => void) => {
        const inicio = performance.now();
        accion();
        return Math.round(performance.now() - inicio);
      };
      const llenar = medir(() => { cambiarSector(id, { contenido }); });
      const separar = medir(() => { cambiarSector(id, { contenido: { ...contenido, separacion: 0.5 } }); });
      motor.cuadro(0.05);
      return { pocas, muchas: motor.contarLlamadas(), llenar, separar };
    });
    console.log('200 mesas', r);
    expect(await mesas(page)).toHaveLength(200);
    expect(r.muchas).toBeLessThan(200);
    expect(r.separar).toBeLessThan(1000);
    expect(errores).toEqual([]);
  });

  test('un toque en 3D elige la mesa que se ve ahí', async ({ page }) => {
    const errores = await enPlano(page);
    await conSeccion(page);
    await page.getByRole('button', { name: t.llenar }).click();
    await hay(page, 8);
    // Con la sección abierta, un toque en 3D elige la mesa que se ve ahí aunque se dibujen todas juntas
    await page.getByRole('radio', { name: textos.vistas.tres }).click();
    await cuadro(page, 2);
    const vista = await page.evaluate(() => {
      const { almacen, sesion, motor } = window.prueba;
      const columna = Object.values(almacen.getState().documento.objetos)
        .filter((o) => o.clase === 'pieza' && o.padre !== null && Math.abs(o.x) < 5)
        .sort((a, b) => b.z - a.z);
      for (const { id, nombre } of columna) {
        sesion.getState().elegir([id]);
        motor.cuadro(0);
        const c = document.querySelector('.capa-plano .seleccion')?.getBoundingClientRect();
        const [x, y] = c ? [c.x + c.width / 2, c.y + c.height / 2] : [0, 0];
        if (x > 420 && x < 940 && y > 150 && y < 400) {
          sesion.getState().elegir([]);
          return { nombre, x, y };
        }
      }
      throw new Error('Ninguna mesa a la vista');
    });
    await cuadro(page);
    await page.mouse.dblclick(vista.x, vista.y);
    expect(await elegidas(page)).toEqual([vista.nombre]);
    expect(errores).toEqual([]);
  });
});
