import type { Page } from '@playwright/test';
import { textos } from '../../src/textos/es';
import { abrir } from './abrir';

/** Abre en el plano, ya quieto. */
export async function enPlano(page: Page) {
  const errores = await abrir(page);
  await page.getByRole('radio', { name: textos.vistas.plano }).click();
  await cuadro(page, 2);
  return errores;
}
export const cuadro = (page: Page, dt = 0.05) =>
  page.evaluate((dt) => {
    window.prueba.motor.cuadro(dt);
    window.prueba.motor.cuadro(0.05);
    // Espera a que termine de dibujar: sin tarjeta gráfica quedan segundos en cola, y un toque parecería sostenido
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }, dt);
export const mesa = (page: Page, n: number) => page.evaluate((n) => {
  const { documento } = window.prueba.almacen.getState();
  const o = Object.values(documento.objetos).find((p) => p.nombre === `Mesa ${String(n)}`);
  if (!o) throw new Error(`Falta la mesa ${String(n)}`);
  return { id: o.id, x: o.x, z: o.z, giro: o.giro };
}, n);
export const elegidas = (page: Page) => page.evaluate(() => {
  const { objetos } = window.prueba.almacen.getState().documento;
  return window.prueba.sesion.getState().seleccion.map((id) => objetos[id]?.nombre);
});
export const pasos = (page: Page) => page.evaluate(() => {
  let n = 0;
  const a = window.prueba.almacen;
  while (a.getState().puedeDeshacer) { a.getState().deshacer(); n++; }
  for (let i = 0; i < n; i++) a.getState().rehacer();
  return n;
});
/** Dónde se ve un punto del terreno, usando las etiquetas de las medidas del lote (40 × 30 m). */
export async function escala(page: Page) {
  return page.evaluate(() => {
    const [ancho, fondo] = [...document.querySelectorAll('.capa-plano .cota')].map((l) => l.getBoundingClientRect());
    if (!ancho || !fondo) throw new Error('Faltan las medidas del terreno');
    return { cx: ancho.x + ancho.width / 2, cy: fondo.y + fondo.height / 2, m: ancho.width / 40 };
  });
}
export async function puntoDe(page: Page, x: number, z: number) {
  const { cx, cy, m } = await escala(page);
  return { x: cx + x * m, y: cy + z * m };
}

/** Toques reales del navegador, con uno o varios dedos. */
export async function crearDedos(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return (type: 'touchStart' | 'touchMove' | 'touchEnd', puntos: { x: number; y: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: puntos.map((p, id) => ({ ...p, id })) });
}
