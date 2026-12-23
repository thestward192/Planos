import { describe, expect, test } from 'vitest';
import {
  agregarVertice, contornoValido, ladosMedidos, moverVertice, ponerLargo, quitarVertice, seCruza,
} from './contorno';
import { contornoRectangular } from './documentoNuevo';
import { estirarRectangulo, giroHacia, type Lado } from './estirar';
import { salirDePadre } from './geometria';

const limites = { ancho: { min: 8, max: 18, paso: 0.5 }, fondo: { min: 6, max: 11, paso: 0.5 } };

describe('estirar', () => {
  const lados: Lado[] = [
    { x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: -1 },
  ];
  test.each([0, 30, 90, -135])('con giro %i, el lado opuesto queda quieto y se respetan los límites', (giro) => {
    const inicio = { ancho: 12, fondo: 8, lugar: { x: 3, z: -5, giro } };
    for (const lado of lados) {
      for (const metros of [2, -3, 50, -50]) {
        const empuje = salirDePadre({ x: lado.x * metros, z: lado.z * metros, giro: 0 }, { x: 0, z: 0, giro });
        const r = estirarRectangulo(inicio, lado, empuje, limites);
        expect(r.ancho).toBe(lado.x === 0 ? 12 : Math.min(18, Math.max(8, 12 + metros)));
        expect(r.fondo).toBe(lado.z === 0 ? 8 : Math.min(11, Math.max(6, 8 + metros)));
        const opuesto = (m: typeof r) =>
          salirDePadre({ x: (-lado.x * m.ancho) / 2, z: (-lado.z * m.fondo) / 2, giro: 0 }, m.lugar);
        expect(opuesto(r).x).toBeCloseTo(opuesto(inicio).x, 3);
        expect(opuesto(r).z).toBeCloseTo(opuesto(inicio).z, 3);
      }
    }
  });

  test('conservar proporción frena cuando una medida llega a su límite', () => {
    const inicio = { ancho: 12, fondo: 8, lugar: { x: 0, z: 0, giro: 0 } };
    const r = estirarRectangulo(inicio, { x: 1, z: 1 }, { x: 30, z: 0 }, limites, true);
    expect([r.ancho, r.fondo]).toEqual([16.5, 11]);
  });

  test('el giro sigue al puntero con el mismo sentido que la escena', () => {
    const centro = { x: 2, z: 2 };
    for (const giro of [0, 45, 90, -30]) {
      const punta = salirDePadre({ x: 0, z: -4, giro: 0 }, { ...centro, giro });
      expect(giroHacia(centro, punta, 15)).toBeCloseTo(giro);
    }
    expect(giroHacia(centro, salirDePadre({ x: 0, z: -4, giro: 0 }, { ...centro, giro: 40 }), 15)).toBe(45);
  });
});

describe('forma libre', () => {
  const lote = contornoRectangular(40, 30);

  test('no se permiten cruces', () => {
    expect(seCruza(lote)).toBe(false);
    const cruzado = [{ x: 0, z: 0 }, { x: 10, z: 10 }, { x: 10, z: 0 }, { x: 0, z: 10 }];
    expect(seCruza(cruzado)).toBe(true);
    expect(contornoValido(cruzado)).toBe(false);
  });

  test('agregar, mover y quitar una esquina', () => {
    const medio = ladosMedidos(lote)[0]?.medio ?? { x: 0, z: 0 };
    const conEntrante = moverVertice(agregarVertice(lote, 0, medio), 1, { x: medio.x, z: 0 });
    expect(conEntrante).toHaveLength(5);
    expect(contornoValido(conEntrante)).toBe(true);
    expect(quitarVertice(conEntrante, 1)).toEqual(lote);
    expect(quitarVertice(lote.slice(0, 3), 0)).toBeNull();
  });

  test('escribir el largo de un lado mueve solo su última esquina', () => {
    const nuevo = ponerLargo(lote, 0, 25);
    expect(ladosMedidos(nuevo ?? [])[0]?.largo).toBeCloseTo(25);
    expect(nuevo?.filter((p, i) => p !== lote[i])).toHaveLength(1);
  });

  test('"afuera" apunta hacia afuera en los dos sentidos', () => {
    for (const forma of [lote, lote.toReversed()]) {
      for (const { medio, afuera } of ladosMedidos(forma)) expect(medio.x * afuera.x + medio.z * afuera.z).toBeGreaterThan(0);
    }
  });
});
