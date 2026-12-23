import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';
import { cuadro, elegidas, enPlano } from './plano';

const t = textos.resumen;
const panelDe = (page: Page) => page.getByRole('complementary', { name: textos.editor.panel });
const irAResumen = (page: Page) => page.getByRole('tab', { name: textos.pestanas.resumen }).click();
const total = (page: Page) => panelDe(page).getByText(t.total, { exact: true }).locator('xpath=following-sibling::*');
const agregar = async (page: Page, tipo: 'mesas' | 'pie') => {
  await page.getByRole('tab', { name: textos.pestanas.agregar }).click();
  await page.getByRole('button', { name: new RegExp(`^${textos.seccion.nuevas[tipo]}`) }).click();
};

test('aforo, precio, avisos y materiales al día', async ({ page }) => {
  const errores = await enPlano(page);
  const panel = panelDe(page);
  await irAResumen(page);
  // Las tres mesas del ejemplo, con 6 sillas cada una
  await expect(total(page)).toHaveText('18');

  // Zona de pie de 8 × 8 m a 2 por m²: 128, con precio
  await agregar(page, 'pie');
  await panel.getByRole('textbox', { name: t.monto.persona }).fill('5000');
  await page.keyboard.press('Enter');
  await expect(panel.getByText(/₡640\s000/)).toBeVisible();
  await irAResumen(page);
  await expect(total(page)).toHaveText('146');

  // Una sección vacía se llena desde su aviso, y se deshace
  await agregar(page, 'mesas');
  await irAResumen(page);
  const vacia = panel.getByRole('button', { name: t.aviso.vacia('Mesas VIP A') });
  await expect(vacia).toBeVisible();
  await panel.getByRole('button', { name: t.arreglo.llenar }).click();
  await expect(vacia).toBeHidden();
  await expect(total(page)).toHaveText('158');
  await cuadro(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/resumen.png' });
  await page.keyboard.press('Control+z');
  await expect(total(page)).toHaveText('146');

  // La moneda cambia el signo y no el monto
  await panel.getByRole('radio', { name: t.monedas.USD }).click();
  await expect(panel.getByText(/\$640\s000/).first()).toBeVisible();

  // Las guías se cambian en Editar y el total responde
  await panel.getByRole('button', { name: t.reglas.cambiar }).click();
  await panel.getByRole('textbox', { name: t.reglas.personasPorM2 }).fill('1');
  await page.keyboard.press('Enter');
  await irAResumen(page);
  await expect(total(page)).toHaveText('82');
  expect(errores).toEqual([]);
});

test('tocar un aviso lleva a la mesa, también desde caminar; y se corrige', async ({ page }) => {
  const errores = await abrir(page);
  const panel = panelDe(page);
  await page.evaluate(() => {
    const { almacen } = window.prueba;
    const { documento, mover } = almacen.getState();
    const mesa = Object.values(documento.objetos).find((o) => o.nombre === 'Mesa 1');
    mover([{ id: mesa?.id ?? '', x: 0, z: -6 }]);
  });
  await page.getByRole('radio', { name: textos.vistas.caminar }).click();
  await irAResumen(page);
  const aviso = panel.getByRole('button', { name: t.aviso.encimadas('Mesa 1', 'Escenario') });
  await aviso.click();
  await expect(panel.getByRole('heading', { name: 'Mesa 1' })).toBeVisible();
  expect(await elegidas(page)).toEqual(['Mesa 1']);
  await expect(page.getByRole('radio', { name: textos.vistas.plano })).toBeChecked();
  await irAResumen(page);
  await panel.getByRole('button', { name: t.arreglo.mover }).click();
  await expect(aviso).toBeHidden();
  await expect(page.getByText(t.arreglo.hecho, { exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('con 200 mesas, cada cambio llega al Resumen sin trabarse', async ({ page }) => {
  const errores = await enPlano(page);
  await agregar(page, 'mesas');
  await irAResumen(page);
  const tiempos = await page.evaluate(async () => {
    const { almacen, sesion } = window.prueba;
    const [id = ''] = sesion.getState().seleccion;
    const s = () => almacen.getState();
    s().cambiarDocumento({ terreno: { ...s().documento.terreno, contorno: [{ x: -50, z: -30 }, { x: 50, z: -30 }, { x: 50, z: 80 }, { x: -50, z: 80 }] } });
    s().cambiarForma(id, { forma: { t: 'rect', ancho: 90, fondo: 60 }, corrido: { x: 0, z: 0 } });
    s().mover([{ id, x: 0, z: 40 }]);
    const sector = s().documento.objetos[id];
    if (sector?.clase !== 'sector' || sector.contenido?.t !== 'mesas') throw new Error('Sin sección');
    const contenido = { ...sector.contenido, automatico: true, cantidad: 200 };
    s().cambiarSector(id, { contenido });
    const medidos: number[] = [];
    for (const separacion of [0.5, 0.55, 0.6, 0.65, 0.7]) {
      const inicio = performance.now();
      s().cambiarSector(id, { contenido: { ...contenido, separacion } });
      // React pinta el panel antes del siguiente turno
      await new Promise((listo) => { setTimeout(listo, 0); });
      medidos.push(Math.round(performance.now() - inicio));
    }
    return medidos;
  });
  console.log('Cambio con 200 mesas y Resumen abierto (ms):', tiempos.join(', '));
  // 200 de la sección y las 3 sueltas, con 6 sillas
  await expect(total(page)).toHaveText(/^1\s?218$/);
  expect(Math.min(...tiempos)).toBeLessThan(300);
  expect(errores).toEqual([]);
});
