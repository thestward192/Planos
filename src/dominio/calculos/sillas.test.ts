import { expect, test } from 'vitest';
import { puestosEnRectangulo, repartirSillas } from './sillas';

test('las medidas del catálogo dan las sillas del catálogo', () => {
  expect(repartirSillas(0.9, 0.9, 4)).toEqual({ atras: 1, adelante: 1, izquierda: 1, derecha: 1 });
  expect(repartirSillas(4, 1.1, 99)).toEqual({ atras: 6, adelante: 6, izquierda: 1, derecha: 1 });
  expect(repartirSillas(1.8, 0.8, 99)).toEqual({ atras: 2, adelante: 2, izquierda: 1, derecha: 1 });
});

test('con pocas sillas se usan primero los lados largos, una frente a otra', () => {
  expect(repartirSillas(1.8, 0.8, 3)).toEqual({ atras: 2, adelante: 1, izquierda: 0, derecha: 0 });
  // También si la mesa es más larga que ancha
  expect(repartirSillas(0.8, 1.8, 2)).toEqual({ atras: 0, adelante: 0, izquierda: 1, derecha: 1 });
});

test('ninguna silla queda sobre otra, en todas las medidas', () => {
  for (let ancho = 0.7; ancho <= 10; ancho += 0.1) {
    for (let fondo = 0.6; fondo <= 1.6; fondo += 0.1) {
      const p = puestosEnRectangulo(ancho, fondo, 99);
      p.forEach((a, i) => { p.slice(i + 1).forEach((b) => { expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.62); }); });
    }
  }
});
