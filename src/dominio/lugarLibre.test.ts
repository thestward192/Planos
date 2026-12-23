import { expect, test } from 'vitest';
import { contornoRectangular } from './documentoNuevo';
import type { Huella } from './huella';
import { primerLugarLibre } from './lugarLibre';

const mesa: Huella = { forma: { t: 'circulo', radio: 1 } };
const centro = { x: 0, z: 0 };

test('usa el punto pedido si está libre y el más cercano si no', () => {
  const lote = contornoRectangular(20, 20);
  expect(primerLugarLibre(lote, [], mesa, centro)).toEqual(centro);
  const otro = primerLugarLibre(lote, [{ huella: mesa, lugar: { ...centro, giro: 0 } }], mesa, centro);
  expect(otro && Math.hypot(otro.x, otro.z)).toBe(2);
});

test('no se sale del terreno, tampoco al empezar desde el borde', () => {
  const escenario: Huella = { forma: { t: 'rect', ancho: 6, fondo: 4 }, dz: 1 };
  const lugar = primerLugarLibre(contornoRectangular(20, 20), [], escenario, { x: 0, z: -10 });
  expect(lugar).toEqual({ x: 0, z: -9 });
});

test('avisa con null cuando ya no cabe', () => {
  const ocupado = { huella: mesa, lugar: { ...centro, giro: 0 } };
  expect(primerLugarLibre(contornoRectangular(3, 3), [ocupado], mesa, centro)).toBeNull();
});

test('responde rápido en un terreno grande y lleno', () => {
  const ocupados = Array.from({ length: 1000 }, (_, i) => ({
    huella: mesa,
    lugar: { x: (i % 40) * 2 - 39, z: Math.floor(i / 40) * 2 - 24, giro: 0 },
  }));
  const antes = performance.now();
  expect(primerLugarLibre(contornoRectangular(82, 200), ocupados, mesa, centro)).not.toBeNull();
  expect(performance.now() - antes).toBeLessThan(200);
});
