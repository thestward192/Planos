import { writeFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import type { Foto } from '../../src/motor/foto';
import { textos } from '../../src/textos/es';
import { cuadro, enPlano, mesa } from './plano';

const fotografiar = (page: Page, foto: Foto) => page.evaluate(async (foto) => {
  const ruta = '/src/motor/foto.ts';
  const { fotografiar } = (await import(ruta)) as typeof import('../../src/motor/foto');
  return fotografiar(foto);
}, foto);

/** Una captura por familia, con todas sus piezas en fila. */
test('las mesas, en fila', async ({ page }) => {
  await page.goto('/');
  const todas = { cordon: true, alfombra: true, tarima: true, mantel: true, centro: true, numero: true };
  const imagen = await fotografiar(page, {
    ancho: 1800, alto: 900, desde: [0.12, 0.6, -0.8],
    piezas: [
      { tipo: 'mesa.cuadrada', x: 9, z: 0 },
      { tipo: 'mesa.rectangular', x: 5.6, z: 0 },
      { tipo: 'mesa.imperial', x: 0.4, z: 0 },
      { tipo: 'mesa.coctelera', x: -4.2, z: 0 },
      { tipo: 'mesa.lounge', x: 8, z: -5 },
      { tipo: 'mesa.reservado', x: 3.7, z: -5 },
      { tipo: 'mesa.redonda', x: 0, z: -5, datos: { opciones: todas } },
      { tipo: 'mesa.rectangular', x: -4.2, z: -5, datos: { opciones: todas, estilo: { tela: 'noche', telaMantel: 'esmeralda' } } },
    ],
  });
  await writeFile('capturas/mesas.webp', Buffer.from(imagen.split(',')[1] ?? '', 'base64'));
});

test('cambiar de tipo conserva lugar, giro y tela, y es un solo paso', async ({ page }) => {
  const errores = await enPlano(page);
  const antes = await mesa(page, 1);
  await page.evaluate((id) => {
    const { almacen, sesion } = window.prueba;
    almacen.getState().mover([{ id, giro: 30 }]);
    almacen.getState().cambiarPieza(id, { estilo: { tela: 'noche' } });
    sesion.getState().elegir([id]);
  }, antes.id);
  await page.getByRole('button', { name: new RegExp(`^${textos.editar.tipo}`) }).click();
  await page.getByRole('radio', { name: 'Mesa rectangular' }).click();
  const objeto = () => page.evaluate((id) => window.prueba.almacen.getState().documento.objetos[id], antes.id);
  expect(await objeto()).toMatchObject({
    tipo: 'mesa.rectangular', x: antes.x, z: antes.z, giro: 30, estilo: { tela: 'noche' }, asientos: { cantidad: 6 },
  });
  await cuadro(page, 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/cambiar-tipo.png' });
  await page.keyboard.press('Control+z');
  expect(await objeto()).toMatchObject({ tipo: 'mesa.redonda', giro: 30 });
  expect(errores).toEqual([]);
});

test('una sección se llena con otro tipo de mesa', async ({ page }) => {
  const errores = await enPlano(page);
  const id = await page.evaluate(() => {
    const { almacen, sesion } = window.prueba;
    const s = almacen.getState();
    s.quitar(s.documento.orden.filter((o) => s.documento.objetos[o]?.nombre.startsWith('Mesa')), 'borrar');
    const id = s.agregarSector({
      nombre: 'VIP A', serie: 'VIP', x: 0, z: 5, color: '#8b5cf6', contorno: { t: 'rect', ancho: 22, fondo: 9 },
      contenido: { t: 'mesas', mesa: 'mesa.redonda', patron: 'cuadricula', separacion: 0.6, margen: 0.5, cantidad: 'maxima', automatico: true },
    });
    sesion.getState().elegir([id]);
    return id;
  });
  const tipos = () => page.evaluate((id) => Object.values(window.prueba.almacen.getState().documento.objetos)
    .flatMap((o) => (o.clase === 'pieza' && o.padre === id ? [o.tipo] : [])), id);
  const boton = page.getByRole('button', { name: /^Tipo ?Mesa redonda/ });
  await boton.click();
  await page.getByRole('radio', { name: 'Lounge VIP' }).click();
  const puestas = await tipos();
  expect(puestas.length).toBeGreaterThan(6);
  expect(new Set(puestas)).toEqual(new Set(['mesa.lounge']));
  // El panel no se corre hacia los lados
  expect(await page.getByRole('tabpanel').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('radio', { name: textos.vistas.tres }).click();
  await cuadro(page, 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'capturas/seccion-lounge.png' });
  expect(errores).toEqual([]);
});
