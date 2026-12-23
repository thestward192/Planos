import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';

const t = textos.proyectos;
const g = textos.guardado;
const EJEMPLO = textos.ejemplo.nombre;

const nombrar = (page: Page, nombre: string) => page.evaluate((nombre) => {
  window.prueba.almacen.getState().cambiarDocumento({ nombre });
}, nombre);
const nombre = (page: Page) => page.evaluate(() => window.prueba.almacen.getState().documento.nombre);
const recargar = async (page: Page) => {
  await page.reload();
  await page.waitForFunction(() => 'prueba' in window);
};
const guardado = (page: Page) => expect(page.getByText(g.listo, { exact: true })).toBeAttached();
const tarjetas = (page: Page) => page.getByRole('list', { name: t.titulo }).getByRole('listitem');
const opcion = async (page: Page, de: string, texto: string) => {
  await page.getByRole('button', { name: t.opcionesDe(de), exact: true }).click();
  await page.getByRole('menuitem', { name: texto }).click();
};

test.use({ viewport: { width: 800, height: 500 } });

test('recargar no pierde nada, ni lo que se cambió justo antes', async ({ page }) => {
  const errores = await abrir(page);
  await nombrar(page, 'Boda');
  await expect(page.getByText(g.guardando)).toBeAttached();
  await guardado(page);
  await recargar(page);
  expect(await nombre(page)).toBe('Boda');
  // Sin esperar los 800 ms
  await nombrar(page, 'Boda de Ana');
  await recargar(page);
  expect(await nombre(page)).toBe('Boda de Ana');
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('rescate')))).toEqual([]);
  expect(errores).toEqual([]);
});

test('la lista: miniatura, renombrar, duplicar, eliminar con deshacer, exportar e importar', async ({ page }) => {
  const errores = await abrir(page);
  await page.getByRole('button', { name: t.titulo, exact: true }).click();
  await expect(tarjetas(page).locator('img')).toHaveCount(1);

  await opcion(page, EJEMPLO, t.renombrar);
  await page.getByRole('textbox', { name: textos.editar.nombre }).fill('Fiesta');
  await page.keyboard.press('Enter');
  await opcion(page, 'Fiesta', t.duplicar);
  await expect(tarjetas(page)).toHaveCount(2);
  await opcion(page, 'Fiesta', t.eliminar);
  await expect(tarjetas(page)).toHaveCount(1);
  await page.getByRole('button', { name: textos.base.deshacer }).click();
  await expect(tarjetas(page)).toHaveCount(2);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'capturas/proyectos.png' });

  const bajada = page.waitForEvent('download');
  await opcion(page, 'Fiesta', t.exportar);
  const archivo = await bajada;
  expect(archivo.suggestedFilename()).toBe('Fiesta.json');
  const texto = readFileSync(await archivo.path(), 'utf8');

  // Dañado: avisa y todo sigue igual
  const entrada = page.locator('input[type=file]');
  await entrada.setInputFiles({ name: 'roto.json', mimeType: 'application/json', buffer: Buffer.from(texto.slice(0, 200)) });
  await expect(page.getByText(t.archivoMalo['no-es-json'])).toBeVisible();
  await entrada.setInputFiles({ name: 'malo.json', mimeType: 'application/json', buffer: Buffer.from(texto.replace('"orden":[', '"orden":[7,')) });
  await expect(page.getByText(t.archivoMalo['datos-invalidos'])).toBeVisible();
  await expect(tarjetas(page)).toHaveCount(2);

  await entrada.setInputFiles({ name: 'bueno.json', mimeType: 'application/json', buffer: Buffer.from(texto) });
  await page.waitForURL(/proyecto/);
  await expect(page.locator('header').getByText('Fiesta')).toBeVisible();
  await page.goBack();
  await expect(tarjetas(page)).toHaveCount(3);
  expect(errores).toEqual([]);
});

test('dos pestañas con el mismo proyecto no se pisan', async ({ page, context }) => {
  const errores = await abrir(page);
  await guardado(page);
  const otra = await context.newPage();
  await otra.goto(page.url());
  await otra.waitForFunction(() => 'prueba' in window);

  // Sin cambios propios, se pone al día sola
  await nombrar(page, 'Desde la primera');
  await expect.poll(() => nombre(otra)).toBe('Desde la primera');

  // Las dos cambian a la vez: gana la que guardó antes y la otra pregunta
  await Promise.all([nombrar(page, 'A'), nombrar(otra, 'B')]);
  const conPregunta = async () => (await page.getByRole('dialog').isVisible() ? page : await otra.getByRole('dialog').isVisible() ? otra : null);
  await expect.poll(async () => (await conPregunta()) !== null, { timeout: 15_000 }).toBe(true);
  const perdio = await conPregunta();
  if (!perdio) throw new Error('Nadie preguntó');
  const suyo = await nombre(perdio);
  await perdio.getByRole('button', { name: g.guardarCopia }).click();
  await expect(perdio.locator('header').getByText(t.misCambios(suyo))).toBeVisible({ timeout: 15_000 });
  await page.goto('/?quieto#/');
  await expect(tarjetas(page)).toHaveCount(2);
  await expect(page.getByText(suyo === 'A' ? 'B' : 'A', { exact: true })).toBeVisible();
  expect(errores).toEqual([]);
});

test('un proyecto dañado o que no existe avisa sin cerrar la app', async ({ page }) => {
  await abrir(page);
  await guardado(page);
  const direccion = page.url();
  await page.getByRole('button', { name: t.titulo, exact: true }).click();
  await expect(tarjetas(page)).toHaveCount(1);
  await page.evaluate(() => new Promise<void>((listo, mal) => {
    const pedido = indexedDB.open('disenador-eventos');
    pedido.onerror = () => { mal(new Error('No abre')); };
    pedido.onsuccess = () => {
      const tx = pedido.result.transaction('documentos', 'readwrite');
      const tabla = tx.objectStore('documentos');
      const todos = tabla.getAll();
      todos.onsuccess = () => {
        for (const fila of todos.result as { id: string }[]) tabla.put({ id: fila.id, documento: { version: 2, nombre: 5 } });
      };
      tx.oncomplete = () => { pedido.result.close(); listo(); };
    };
  }));
  await page.goto(direccion);
  await expect(page.getByText(t.noSeAbrio.danado)).toBeVisible();
  const bajada = page.waitForEvent('download');
  await page.getByRole('button', { name: t.descargarDanado }).click();
  expect(readFileSync(await (await bajada).path(), 'utf8')).toContain('"nombre":5');
  await page.goto('/?quieto#/proyecto/no-existe');
  await expect(page.getByText(t.noSeAbrio.falta)).toBeVisible();
  await page.getByRole('button', { name: t.volver }).click();
  await expect(tarjetas(page)).toHaveCount(1);
});

test('si el navegador no deja guardar, se puede diseñar y se avisa', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Bloqueado', 'SecurityError'); };
  });
  await page.goto('/?quieto');
  await expect(page.getByText(t.sinGuardado)).toBeVisible();
  await page.getByRole('button', { name: t.nuevo }).click();
  await page.waitForFunction(() => 'prueba' in window);
  await nombrar(page, 'Sin permiso');
  await page.getByRole('button', { name: g.sinGuardar }).click({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: g.error.titulo })).toBeVisible();
});
