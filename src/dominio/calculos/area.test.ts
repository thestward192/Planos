import { expect, test } from 'vitest';
import { contornoRectangular } from '../documentoNuevo';
import { contornoDeSeccion } from '../forma';
import { areaLibre, personasDePie } from './area';

const zona = contornoRectangular(20, 30);
const en = (ancho: number, fondo: number, x: number, z: number, giro = 0) =>
  contornoDeSeccion({ t: 'rect', ancho, fondo }, { x, z, giro });

test('caso de docs/CALCULOS.md: 20 × 30 m a 2 por m² son 1.200', () => {
  expect(personasDePie(areaLibre(zona), 2)).toBe(1200);
  expect(personasDePie(areaLibre(contornoDeSeccion({ t: 'rect', ancho: 20, fondo: 30 }, { x: 3.3, z: 1.7, giro: 90 })), 2)).toBe(1200);
});

test('descuenta lo que está encima, una sola vez y solo la parte que toca', () => {
  expect(areaLibre(zona, [en(5, 4, 0, 0)])).toBeCloseTo(580);
  expect(areaLibre(zona, [en(5, 4, 0, 0), en(5, 4, 0, 0)])).toBeCloseTo(580);
  expect(areaLibre(zona, [en(4, 4, 0, 0), en(4, 4, 2, 0)])).toBeCloseTo(576);
  expect(areaLibre(zona, [en(6, 4, 10, 0)])).toBeCloseTo(588);
  expect(areaLibre(zona, [en(6, 4, 50, 0)])).toBeCloseTo(600);
  expect(areaLibre(zona, [en(40, 40, 0, 0)])).toBe(0);
  expect(areaLibre(zona, [en(4, 4, 0, 0, 45)])).toBeCloseTo(584);
});

test('lo que se sale del terreno no cuenta', () => {
  expect(areaLibre(en(10, 10, 10, 0), [], zona)).toBeCloseTo(50);
});

test('formas curvas y con entrantes', () => {
  const circulo = contornoDeSeccion({ t: 'circulo', radio: 5 }, { x: 0, z: 0, giro: 0 });
  expect(areaLibre(circulo) / (Math.PI * 25)).toBeCloseTo(1, 1);
  expect(areaLibre(zona, [circulo])).toBeCloseTo(600 - areaLibre(circulo), 1);
  const ele = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 4 }, { x: 4, z: 4 }, { x: 4, z: 10 }, { x: 0, z: 10 }];
  expect(areaLibre(ele)).toBeCloseTo(64);
});
