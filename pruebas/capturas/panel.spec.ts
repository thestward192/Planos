import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';

const documento = (page: Page) => page.evaluate(() => window.prueba.almacen.getState().documento);
const primera = async (page: Page, tipo: string) => {
  const pieza = Object.values((await documento(page)).objetos).find((o) => o.clase === 'pieza' && o.tipo === tipo);
  if (pieza?.clase !== 'pieza') throw new Error(`Falta ${tipo}`);
  return pieza;
};
const pintar = (page: Page) =>
  page.evaluate(() => {
    window.prueba.motor.cuadro(2);
    window.prueba.motor.cuadro(0.05);
  });

test('el panel cambia cualquier dato de escenario y mesa, y se deshace', async ({ page }) => {
  const errores = await abrir(page);
  const panel = page.getByRole('complementary', { name: textos.editor.panel });
  const escribir = async (campo: string, valor: string) => {
    await panel.getByRole('textbox', { name: campo, exact: true }).fill(valor);
    await page.keyboard.press('Enter');
  };

  await panel.getByRole('button', { name: /^Escenario/ }).click();
  await escribir('Ancho (m)', '10');
  await escribir('Fondo (m)', '7');
  await escribir('Alto (m)', '1,5');
  await escribir('Alto de las torres (m)', '99');
  await expect(panel.getByText('Lo máximo es 9 m')).toBeVisible();
  await panel.getByRole('radio', { name: 'Hielo' }).click();
  const escenario = await primera(page, 'escenario.dj');
  expect(escenario.medidas).toEqual({ ancho: 10, fondo: 7, alto: 1.5, torre: 9 });
  expect(escenario.estilo.luces).toBe('hielo');

  await panel.getByRole('button', { name: textos.editar.volver }).click();
  await panel.getByRole('button', { name: /^Mesa 1/ }).click();
  await panel.getByRole('radio', { name: 'Esmeralda' }).click();
  await panel.getByRole('switch', { name: 'Cordón VIP' }).click();
  await panel.getByRole('button', { name: 'Agregar: Sillas' }).click();
  await escribir('A lo largo (m)', '6');
  await escribir('Giro (°)', '45');
  const mesa = await primera(page, 'mesa.redonda');
  expect(mesa).toMatchObject({ estilo: { tela: 'esmeralda' }, opciones: { cordon: false }, asientos: { cantidad: 7 }, z: 6, giro: 45 });

  // Todo un arrastre del deslizador es un solo paso, y una mesa más chica ofrece menos sillas.
  const perilla = panel.getByRole('slider', { name: 'Diámetro' });
  await perilla.scrollIntoViewIfNeeded();
  const caja = await perilla.boundingBox();
  if (!caja) throw new Error('No se ve el deslizador');
  await page.mouse.move(caja.x + 14, caja.y + 14);
  await page.mouse.down();
  await page.mouse.move(caja.x - 200, caja.y + 14, { steps: 8 });
  await page.mouse.up();
  expect((await primera(page, 'mesa.redonda')).medidas.diametro).toBe(0.9);
  await expect(panel.getByRole('textbox', { name: 'Sillas' })).toHaveValue('6');
  await page.keyboard.press('Control+z');
  expect((await primera(page, 'mesa.redonda')).medidas.diametro).toBe(1.5);
  await page.keyboard.press('Control+z');
  expect((await primera(page, 'mesa.redonda')).giro).toBe(0);
  await page.getByRole('button', { name: textos.editor.rehacer }).click();
  expect((await primera(page, 'mesa.redonda')).giro).toBe(45);

  await page.getByRole('radio', { name: textos.vistas.plano }).click();
  await panel.getByRole('heading', { name: 'Mesa 1' }).scrollIntoViewIfNeeded();
  await pintar(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/panel-computadora.png' });

  // Al esconderlo, el plano ocupa todo.
  const lienzo = page.locator('canvas');
  const antes = (await lienzo.boundingBox())?.width ?? 0;
  await page.getByRole('button', { name: textos.editor.ocultarPanel }).click();
  await expect(panel).toHaveCount(0);
  expect((await lienzo.boundingBox())?.width).toBeCloseTo(antes + 340, 0);
  expect(errores).toEqual([]);
});

test('un campo nuevo en el catálogo aparece solo en el panel', async ({ page }) => {
  const errores = await abrir(page);
  await page.evaluate(async () => {
    const ruta = '/src/catalogo/indice.ts';
    const { CATALOGO } = (await import(ruta)) as typeof import('../../src/catalogo/indice');
    const def = CATALOGO.get('mesa.redonda');
    if (!def) throw new Error('Falta la mesa');
    def.medidas.repisa = { base: 0.3, min: 0.1, max: 0.5, paso: 0.05, unidad: 'm' };
    def.estilos.borde = ['liso', 'curvo'];
    def.opciones.florero = false;
  });
  await page.getByRole('button', { name: /^Mesa 1/ }).click();
  await page.getByRole('textbox', { name: 'Repisa (m)' }).fill('0,4');
  await page.keyboard.press('Enter');
  await page.getByRole('radio', { name: 'Curvo' }).click();
  await page.getByRole('switch', { name: 'Florero' }).click();
  const { medidas, estilo, opciones } = await primera(page, 'mesa.redonda');
  expect([medidas.repisa, estilo.borde, opciones.florero]).toEqual([0.4, 'curvo', true]);
  expect(errores).toEqual([]);
});

test('agregar, duplicar, eliminar y empezar de cero', async ({ page }) => {
  const errores = await abrir(page);
  const cuantas = async () => (await documento(page)).orden.length;
  await page.getByRole('tab', { name: textos.pestanas.agregar }).click();
  await page.getByRole('searchbox').fill('REDONDA');
  await page.getByRole('button', { name: /^Mesa redonda/ }).click();
  expect(await cuantas()).toBe(5);
  await page.getByRole('button', { name: textos.base.deshacer }).last().click();
  expect(await cuantas()).toBe(4);

  await page.getByRole('tab', { name: textos.pestanas.editar }).click();
  await page.getByRole('button', { name: /^Mesa 1/ }).click();
  await page.getByRole('button', { name: textos.editar.duplicar }).click();
  await expect(page.getByRole('heading', { name: 'Mesa 4' })).toBeVisible();
  await page.getByRole('button', { name: textos.editar.eliminar }).click();
  expect(await cuantas()).toBe(4);
  // Otro cambio quita el aviso: Deshacer nunca deshace algo distinto.
  await expect(page.getByText('Mesa 4: eliminada').first()).toBeVisible();
  await page.getByRole('button', { name: textos.vistas.deDia }).click();
  await expect(page.getByText('Mesa 4: eliminada')).toHaveCount(0);

  // Terreno: se cambia desde el panel y sigue el arrastre sin trabarse.
  await page.getByRole('textbox', { name: 'Ancho (m)' }).fill('50');
  await page.keyboard.press('Enter');
  expect((await documento(page)).terreno.contorno[1]).toEqual({ x: 25, z: -15 });
  const porCambio = await page.evaluate(() => {
    const { almacen } = window.prueba;
    const { terreno } = almacen.getState().documento;
    const antes = performance.now();
    for (let i = 1; i <= 10; i++) {
      const contorno = terreno.contorno.map((p) => ({ x: p.x * (1 + i / 100), z: p.z }));
      almacen.getState().cambiarDocumento({ terreno: { ...terreno, contorno } }, { grupo: 'terreno' });
    }
    return (performance.now() - antes) / 10;
  });
  // Repintar las texturas del suelo en cada cambio tardaba el doble o más
  console.log(`Cambiar el terreno: ${porCambio.toFixed(1)} ms`);

  await page.evaluate(() => {
    const { documento: d, quitar } = window.prueba.almacen.getState();
    quitar([...d.orden], 'borrar');
  });
  await page.getByRole('button', { name: textos.editor.agregarEscenario }).click();
  expect((await primera(page, 'escenario.dj')).z).toBeLessThan(-8);
  expect(errores).toEqual([]);
});

test.describe('tablet vertical', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('el panel es una hoja y al caminar no se pierde el lugar', async ({ page }) => {
    const errores = await abrir(page);
    const hoja = page.getByRole('region', { name: textos.editor.panel });
    const agarre = hoja.getByRole('slider', { name: textos.base.alturaHoja(textos.editor.panel) });
    await page.getByRole('radio', { name: textos.vistas.caminar }).click();
    await pintar(page);
    const camara = () => page.evaluate(() => {
      window.prueba.motor.cuadro(0.05);
      return window.prueba.motor.informe().camara;
    });
    // Las flechas sobre un control del panel no hacen caminar
    const antes = await camara();
    await agarre.focus();
    await page.keyboard.down('ArrowDown');
    await camara();
    await page.keyboard.up('ArrowDown');
    await expect(agarre).toHaveAttribute('aria-valuetext', textos.base.alturas.asomada);
    expect(await camara()).toEqual(antes);

    await page.keyboard.press('ArrowUp');
    await page.getByRole('radio', { name: textos.vistas.tres }).click();
    await hoja.getByRole('button', { name: /^Mesa 2/ }).click();
    await expect(hoja.getByRole('heading', { name: 'Mesa 2' })).toBeInViewport();
    // El foco sigue en el panel: primero su contenido y luego el primer botón
    await page.keyboard.press('Tab');
    await expect(hoja.getByRole('tabpanel')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(hoja.getByRole('button', { name: textos.editar.volver })).toBeFocused();
    await pintar(page);
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'capturas/panel-tablet.png' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
    expect(errores).toEqual([]);
  });
});
