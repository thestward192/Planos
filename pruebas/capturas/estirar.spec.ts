import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { crearDedos, cuadro, enPlano, escala, mesa, pasos, puntoDe } from './plano';

const escenario = (page: Page) => page.evaluate(() => {
  const { objetos } = window.prueba.almacen.getState().documento;
  const o = Object.values(objetos).find((p) => p.nombre === 'Escenario');
  if (o?.clase !== 'pieza') throw new Error('Falta el escenario');
  return { id: o.id, x: o.x, z: o.z, giro: o.giro, ancho: o.medidas.ancho ?? 0, fondo: o.medidas.fondo ?? 0 };
});
const contorno = (page: Page) => page.evaluate(() => window.prueba.almacen.getState().documento.terreno.contorno);
const elegir = async (page: Page, id: string) => {
  await page.evaluate((id) => { window.prueba.sesion.getState().elegir([id]); }, id);
  await cuadro(page);
};
/** Centro en pantalla de cada punto de control visible. */
const controles = (page: Page, clase = '.control') => page.evaluate((clase) =>
  [...document.querySelectorAll<SVGElement>(`.capa-plano ${clase}`)]
    .filter((c) => c.style.display !== 'none')
    .map((c) => c.getBoundingClientRect())
    .map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })), clase);
async function arrastrar(page: Page, desde: { x: number; y: number }, dx: number, dy: number) {
  await page.mouse.move(desde.x, desde.y);
  await page.mouse.down();
  await page.mouse.move(desde.x + dx, desde.y + dy, { steps: 4 });
}
const masCerca = (puntos: { x: number; y: number }[], p: { x: number; y: number }) => {
  const [mejor] = puntos.toSorted((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  if (!mejor) throw new Error('No hay puntos de control');
  return mejor;
};

test('estirar y girar el escenario: un paso cada uno y el lado opuesto quieto', async ({ page }) => {
  const errores = await enPlano(page);
  const antes = await escenario(page);
  await elegir(page, antes.id);
  const { m } = await escala(page);
  // Ocho para estirar y uno para girar
  expect(await controles(page)).toHaveLength(9);

  const derecha = masCerca(await controles(page), await puntoDe(page, antes.x + antes.ancho / 2, antes.z));
  await arrastrar(page, derecha, 3.1 * m, 5);
  await cuadro(page);
  // La medida se ve en vivo y el documento todavía no cambia
  await expect(page.locator('.capa-plano span', { hasText: '15 m' })).toHaveCount(1);
  expect(await escenario(page)).toEqual(antes);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/estirar-escenario.png' });
  await page.mouse.up();
  const ancho = await escenario(page);
  expect([ancho.ancho, ancho.fondo]).toEqual([15, antes.fondo]);
  expect(ancho.x - ancho.ancho / 2).toBeCloseTo(antes.x - antes.ancho / 2);
  expect(await pasos(page)).toBe(1);

  // Muy lejos: se queda en el máximo
  await cuadro(page);
  await arrastrar(page, masCerca(await controles(page), await puntoDe(page, ancho.x + 7.5, ancho.z)), 20 * m, 0);
  await page.mouse.up();
  expect((await escenario(page)).ancho).toBe(18);

  await cuadro(page);
  const e = await escenario(page);
  const [punta] = await controles(page, '.girar');
  const centro = await puntoDe(page, e.x, e.z);
  if (!punta) throw new Error('Falta el punto para girar');
  const radio = centro.y - punta.y;
  await page.mouse.move(punta.x, punta.y);
  await page.mouse.down();
  await page.mouse.move(centro.x - radio * 0.75, centro.y - radio * 0.7, { steps: 5 });
  await cuadro(page);
  await expect(page.locator('.capa-plano span', { hasText: '45°' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect((await escenario(page)).giro).toBe(e.giro);
  expect(await pasos(page)).toBe(2);
  expect(errores).toEqual([]);
});

test.describe('en pequeño', () => {
  test.use({ viewport: { width: 1024, height: 520 } });

  test('una medida se toca y se escribe', async ({ page }) => {
    const errores = await enPlano(page);
    const escribir = async (etiqueta: string, campo: string, texto: string) => {
      const caja = await page.locator('.capa-plano span', { hasText: etiqueta }).boundingBox();
      if (!caja) throw new Error(`No se ve ${etiqueta}`);
      await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2);
      const entrada = page.getByRole('textbox', { name: campo, exact: true }).last();
      await expect(entrada).toBeFocused();
      await entrada.fill(texto);
      await page.keyboard.press('Enter');
      await cuadro(page);
    };
    await escribir('12 m', 'Ancho (m)', '14,5');
    expect((await escenario(page)).ancho).toBe(14.5);
    await escribir('14,5 m', 'Ancho (m)', '90');
    expect((await escenario(page)).ancho).toBe(18);
    await expect(page.getByText(textos.base.maximo('18 m')).first()).toBeVisible();
    await escribir('30 m', 'Fondo del terreno (m)', '34');
    expect((await contorno(page)).map((p) => p.z)).toEqual([-17, -17, 17, 17]);
    expect(await pasos(page)).toBe(3);

    const { id } = await mesa(page, 1);
    await elegir(page, id);
    await escribir('Ø 1,5 m', 'Diámetro (m)', '2');
    expect(await page.evaluate((id) => {
      const o = window.prueba.almacen.getState().documento.objetos[id];
      return o?.clase === 'pieza' ? o.medidas.diametro : null;
    }, id)).toBe(2);
    const z = (await mesa(page, 1)).z;
    await escribir('a 8,5 m', textos.plano.distanciaAlEscenario + ' (m)', '10');
    expect((await mesa(page, 1)).z).toBeGreaterThan(z);
    await expect(page.locator('.capa-plano span', { hasText: 'a 10 m' })).toHaveCount(1);
    expect(errores).toEqual([]);
  });

  test('el terreno se estira, se le agregan esquinas y se le quitan', async ({ page }) => {
    const errores = await enPlano(page);
    const { m } = await escala(page);
    await page.getByRole('switch', { name: textos.terreno.ajustar }).click();
    await cuadro(page);
    expect(await controles(page)).toHaveLength(8);
    await arrastrar(page, masCerca(await controles(page), await puntoDe(page, 20, 0)), -8.1 * m, 0);
    await page.mouse.up();
    expect((await contorno(page)).map((p) => p.x)).toEqual([-20, 12, 12, -20]);

    await page.getByRole('radio', { name: textos.terreno.formas.libre }).click();
    await cuadro(page);
    expect(await controles(page, '.medio')).toHaveLength(4);
    const medio = await page.locator('.capa-plano .medio').nth(1).boundingBox();
    if (!medio) throw new Error('Falta el punto medio');
    await arrastrar(page, { x: medio.x + medio.width / 2, y: medio.y + medio.height / 2 }, 4 * m, 0);
    await page.mouse.up();
    const cinco = await contorno(page);
    expect(cinco).toHaveLength(5);
    expect(cinco[2]?.x).toBeCloseTo(16);
    await cuadro(page);
    // Cada lado muestra su largo
    expect(await page.locator('.capa-plano line.cota').count()).toBe(7);

    // La esquina nueva queda elegida: Supr la quita
    await expect(page.getByRole('button', { name: textos.terreno.quitarEsquina })).toBeVisible();
    await page.keyboard.press('Delete');
    expect(await contorno(page)).toHaveLength(4);
    expect(await pasos(page)).toBe(3);
    await page.keyboard.press('Escape');
    await cuadro(page);
    expect(await controles(page)).toHaveLength(0);
    expect(errores).toEqual([]);
  });
});

test.describe('con el dedo', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

  test('estirar, mover y escribir no se confunden', async ({ page }) => {
    const errores = await enPlano(page);
    const dedos = await crearDedos(page);
    const { id, x, z } = await mesa(page, 1);
    await elegir(page, id);
    const { m } = await escala(page);
    const deslizar = async (p: { x: number; y: number }, dx: number) => {
      await dedos('touchStart', [p]);
      for (const k of [0.5, 1]) await dedos('touchMove', [{ x: p.x + dx * k, y: p.y }]);
      await dedos('touchEnd', []);
      await cuadro(page);
    };
    const diametro = () => page.evaluate((id) => {
      const o = window.prueba.almacen.getState().documento.objetos[id];
      return o?.clase === 'pieza' ? o.medidas.diametro : null;
    }, id);

    // El punto de la derecha estira y no mueve
    const centro = await puntoDe(page, x, z);
    const punto = (await controles(page)).toSorted((a, b) => b.x - a.x)[0];
    if (!punto) throw new Error('Falta el punto');
    await deslizar(punto, 14);
    expect(await diametro()).toBeGreaterThan(1.5);
    expect(await mesa(page, 1)).toMatchObject({ x, z });
    // El centro mueve y no estira
    const nuevo = await diametro();
    await deslizar(centro, 4 * m);
    expect((await mesa(page, 1)).x).toBeGreaterThan(x + 2);
    expect(await diametro()).toBe(nuevo);

    const caja = await page.locator('.capa-plano span', { hasText: '40 m' }).boundingBox();
    if (!caja) throw new Error('Falta la medida');
    await page.touchscreen.tap(caja.x + 10, caja.y + 8);
    await expect(page.getByRole('textbox', { name: 'Ancho del terreno (m)' })).toBeFocused();
    expect(errores).toEqual([]);
  });
});
