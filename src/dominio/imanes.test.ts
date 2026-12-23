import { describe, expect, test } from 'vitest';
import { alinear, distribuir } from './alinear';
import { contornoRectangular } from './documentoNuevo';
import { aSuPadre, type Caja, lugarEnTerreno } from './geometria';
import type { Huella } from './huella';
import { pegar, separaciones } from './imanes';
import { buscarProblemas } from './problemas';

const caja = (x: number, z: number, r = 1): Caja => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
const base = { cuadricula: 0.25, tolerancia: 0.2, vecinos: [] };

describe('pegar', () => {
  test('sin vecinos cerca, el centro cae en la cuadrícula', () => {
    const r = pegar({ ...base, caja: caja(1.1, 2.4), centro: { x: 1.1, z: 2.4 } });
    expect([1.1 + r.dx, 2.4 + r.dz]).toEqual([1, 2.5]);
    expect(r.guias).toEqual([]);
  });

  test('sin imán no se corre', () => {
    const r = pegar({ ...base, cuadricula: 0, tolerancia: 0, vecinos: [caja(5, 2)], caja: caja(1.13, 2.01), centro: { x: 1.13, z: 2.01 } });
    expect(r).toEqual({ dx: 0, dz: 0, guias: [] });
  });

  test('alinea con el vecino antes que con la cuadrícula y muestra la guía', () => {
    const r = pegar({ ...base, vecinos: [caja(6, 2.13)], caja: caja(1.1, 2), centro: { x: 1.1, z: 2 } });
    expect(2 + r.dz).toBeCloseTo(2.13);
    // Mismo tamaño: coinciden los dos bordes y el centro
    expect(r.guias).toHaveLength(3);
    expect(r.guias[0]).toEqual({ desde: { x: 0, z: 2.13 }, hasta: { x: 7, z: 2.13 } });
  });

  test('la atracción depende de la tolerancia, o sea del acercamiento', () => {
    const en = (tolerancia: number) =>
      pegar({ ...base, cuadricula: 0, tolerancia, vecinos: [caja(6, 2)], caja: caja(0, 2.3), centro: { x: 0, z: 2.3 } }).dz;
    expect(en(0.05)).toBe(0);
    expect(en(0.4)).toBeCloseTo(-0.3);
  });
});

test('separaciones: el más próximo de cada lado, sin contar los que no están enfrente', () => {
  const r = separaciones(caja(0, 0), [caja(4, 0.5), caja(8, 0), caja(0, -5), caja(4, 9)]);
  expect(r.map((s) => s.metros).sort()).toEqual([2, 3]);
});

describe('buscarProblemas', () => {
  const mesa: Huella = { forma: { t: 'circulo', radio: 1 } };
  const lote = contornoRectangular(20, 20);
  const en = (id: string, x: number, z: number, huella = mesa, giro = 0) => ({ id, huella, lugar: { x, z, giro } });

  test('tocarse no es encimarse', () => {
    expect(buscarProblemas(lote, [en('a', 0, 0), en('b', 2, 0)]).size).toBe(0);
    expect(buscarProblemas(lote, [en('a', 0, 0), en('b', 1.9, 0)]).get('b')).toMatchObject({ encimadaCon: ['a'], fuera: false });
  });

  test('en diagonal, las cajas se tocan pero las mesas no', () => {
    expect(buscarProblemas(lote, [en('a', 0, 0), en('b', 1.6, 1.6)]).size).toBe(0);
  });

  test('cuenta el giro y el borde del terreno', () => {
    const tarima: Huella = { forma: { t: 'rect', ancho: 6, fondo: 1 } };
    expect(buscarProblemas(lote, [en('a', 0, 0, tarima), en('b', 0, 2)]).size).toBe(0);
    expect(buscarProblemas(lote, [en('a', 0, 0, tarima, 90), en('b', 0, 2)]).size).toBe(2);
    expect(buscarProblemas(lote, [en('a', 9.5, 0)]).get('a')?.fuera).toBe(true);
    expect(buscarProblemas(lote, [en('a', 9, 0)]).size).toBe(0);
  });
});

test('alinear y distribuir', () => {
  const cajas = [caja(0, 0), caja(3, 5, 2), caja(10, 2)];
  expect(alinear(cajas, 'izquierda').map((d) => d.x)).toEqual([0, -2, -10]);
  expect(alinear(cajas, 'medio').map((d) => d.z)).toEqual([3, -2, 1]);
  // Espacio total 12 - 2 - 4 - 2 = 4, o sea 2 entre cada una: la del medio va de 3 a 7
  expect(distribuir(cajas, 'x').map((d) => d.x)).toEqual([0, 2, 0]);
});

test('un punto del terreno se guarda respecto a su sector', () => {
  const objetos = {
    s: { x: 5, z: 2, giro: 90, padre: null },
    m: { x: 1, z: 3, giro: 0, padre: 's' },
  };
  const r = aSuPadre(objetos, 'm', lugarEnTerreno(objetos, 'm'));
  expect(r.x).toBeCloseTo(1);
  expect(r.z).toBeCloseTo(3);
});
