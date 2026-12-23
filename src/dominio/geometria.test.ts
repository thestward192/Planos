import { describe, expect, test } from 'vitest';
import { cuantoDeNoche } from './ambiente';
import { sillasQueCaben } from './calculos/sillas';
import { contornoRectangular } from './documentoNuevo';
import { entrarA, estaDentro, lugarEnTerreno, salirDePadre, tramosDentro } from './geometria';
import { bordeDeHuella, sacarDeHuella } from './huella';

const ele = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 4 }, { x: 4, z: 4 }, { x: 4, z: 10 }, { x: 0, z: 10 }];

test('entrar y salir de un lugar girado es ida y vuelta', () => {
  const lugar = { x: 3, z: -2, giro: 37 };
  const { x, z } = salirDePadre({ x: 1.5, z: 4, giro: 0 }, lugar);
  const p = entrarA({ x, z }, lugar);
  expect(p.x).toBeCloseTo(1.5);
  expect(p.z).toBeCloseTo(4);
});

test('una mesa suma la posición y el giro de sus sectores', () => {
  const objetos = {
    a: { x: 10, z: 0, giro: 90, padre: null },
    b: { x: 0, z: 5, giro: 0, padre: 'a' },
    m: { x: 1, z: 0, giro: 10, padre: 'b' },
  };
  const lugar = lugarEnTerreno(objetos, 'm');
  expect(lugar.x).toBeCloseTo(15);
  expect(lugar.z).toBeCloseTo(-1);
  expect(lugar.giro).toBe(100);
});

test('terreno en L: tramos y puntos adentro', () => {
  expect(tramosDentro(ele, 'z', 2)).toEqual([[0, 10]]);
  expect(tramosDentro(ele, 'z', 7)).toEqual([[0, 4]]);
  expect(estaDentro(ele, { x: 2, z: 8 })).toBe(true);
  expect(estaDentro(ele, { x: 8, z: 8 })).toBe(false);
  expect(estaDentro(contornoRectangular(40, 30), { x: 20.05, z: 0 }, 0.1)).toBe(true);
});

describe('huella', () => {
  const lugar = { x: 5, z: 5, giro: 90 };
  test('caminar contra una mesa deja a la persona en el borde', () => {
    const mesa = { forma: { t: 'circulo' as const, radio: 2 } };
    const p = sacarDeHuella({ x: 6, z: 5 }, mesa, lugar);
    expect(p.x).toBeCloseTo(7);
    expect(p.z).toBeCloseTo(5);
    const lejos = { x: 9, z: 5 };
    expect(sacarDeHuella(lejos, mesa, lugar)).toBe(lejos);
  });
  test('un rectángulo girado saca por el lado más cercano', () => {
    const tarima = { forma: { t: 'rect' as const, ancho: 10, fondo: 4 }, dz: 1 };
    // Girado 90°, su frente mira a +X: ocupa x de 4 a 8 y z de 0 a 10.
    const p = sacarDeHuella({ x: 7.5, z: 6 }, tarima, lugar);
    expect(p.x).toBeCloseTo(8);
    expect(p.z).toBeCloseTo(6);
    const xs = bordeDeHuella(tarima, lugar).map((q) => q.x);
    expect(Math.min(...xs)).toBeCloseTo(4);
    expect(Math.max(...xs)).toBeCloseTo(8);
  });
});

test('sillas máximas de CALCULOS.md', () => {
  expect([1.5, 1].map((d) => sillasQueCaben(d))).toEqual([9, 7]);
});

test('noche y día según la hora', () => {
  expect([0, 21, 24, 12, 6, 18].map(cuantoDeNoche)).toEqual([1, 1, 1, 0, 0.5, 0.5]);
});
