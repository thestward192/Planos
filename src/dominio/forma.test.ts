import { describe, expect, test } from 'vitest';
import { largoDe, pasarBorde, postesDeBorde } from './borde';
import { contornoRectangular } from './documentoNuevo';
import { contornoDeSeccion, convertirForma, ladosDeForma, puntosDeForma, recentrar } from './forma';
import { cajaDe } from './geometria';
import { buscarProblemas } from './problemas';
import type { Borde, Forma } from './tipos';

const FORMAS: Forma[] = [
  { t: 'rect', ancho: 10, fondo: 6 },
  { t: 'circulo', radio: 4 },
  { t: 'arco', radioInt: 6, radioExt: 12, desde: -40, hasta: 40 },
  { t: 'libre', puntos: [{ x: -5, z: -3 }, { x: 5, z: -3 }, { x: 5, z: 1 }, { x: 0, z: 1 }, { x: -5, z: 5 }] },
];

describe('formas', () => {
  test.each(FORMAS)('los lados de $t se encadenan y cierran', (forma) => {
    const lados = ladosDeForma(forma);
    lados.forEach((lado, i) => {
      const siguiente = lados[(i + 1) % lados.length]?.[0];
      expect(lado.at(-1)?.x).toBeCloseTo(siguiente?.x ?? NaN);
      expect(lado.at(-1)?.z).toBeCloseTo(siguiente?.z ?? NaN);
    });
  });

  test('convertir conserva el lugar y más o menos el tamaño', () => {
    for (const forma of FORMAS) {
      const antes = cajaDe(puntosDeForma(forma));
      for (const t of ['rect', 'circulo', 'arco', 'libre'] as const) {
        const { forma: nueva, corrido } = convertirForma(forma, t);
        const c = cajaDe(puntosDeForma(nueva));
        expect(nueva.t).toBe(t);
        expect((c.minX + c.maxX) / 2 + corrido.x).toBeCloseTo((antes.minX + antes.maxX) / 2, 1);
        if (t !== 'circulo') expect(c.maxX - c.minX).toBeCloseTo(antes.maxX - antes.minX, 0);
      }
    }
  });

  test('recentrar no mueve las esquinas en el terreno', () => {
    const forma: Forma = { t: 'libre', puntos: [{ x: 2, z: 2 }, { x: 8, z: 2 }, { x: 8, z: 6 }] };
    const { forma: nueva, corrido } = recentrar(forma);
    const lugar = { x: 1, z: 1, giro: 30 };
    const [origen] = contornoDeSeccion({ t: 'libre', puntos: [corrido, corrido, corrido] }, lugar);
    const despues = contornoDeSeccion(nueva, { ...lugar, ...origen });
    contornoDeSeccion(forma, lugar).forEach((p, i) => {
      expect(despues[i]?.x).toBeCloseTo(p.x, 3);
      expect(despues[i]?.z).toBeCloseTo(p.z, 3);
    });
  });
});

describe('borde', () => {
  const rect = FORMAS[0] ?? { t: 'circulo', radio: 1 };
  const borde: Borde = { tipo: 'cinta', lados: 'todos', entradas: [{ lado: 2, en: 4, ancho: 2 }] };

  test('la entrada deja el hueco pedido', () => {
    const tramos = postesDeBorde(rect, borde, 2);
    expect(tramos).toHaveLength(5);
    expect(tramos.reduce((suma, t) => suma + largoDe(t), 0)).toBeCloseTo(32 - 2);
    for (const t of tramos) {
      t.slice(1).forEach((p, i) => { expect(Math.hypot(p.x - (t[i]?.x ?? 0), p.z - (t[i]?.z ?? 0))).toBeLessThanOrEqual(2.001); });
    }
  });

  test('solo los lados elegidos', () => {
    expect(postesDeBorde(rect, { ...borde, lados: [0], entradas: [] }, 2)).toHaveLength(1);
  });

  test('al agregar una esquina, la entrada y los lados siguen donde estaban', () => {
    const puntos = puntosDeForma(rect);
    const nueva: Forma = { t: 'libre', puntos: [...puntos.slice(0, 1), { x: 0, z: -4 }, ...puntos.slice(1)] };
    const r = pasarBorde({ ...borde, lados: [2] }, rect, nueva, { x: 0, z: 0 });
    expect(r.lados).toEqual([3]);
    expect(r.entradas).toEqual([{ lado: 3, en: 4, ancho: 2 }]);
  });

  test('al achicar, la entrada no se sale del lado', () => {
    const r = pasarBorde(borde, rect, { t: 'rect', ancho: 3, fondo: 6 }, { x: 0, z: 0 });
    expect(r.entradas).toEqual([{ lado: 2, en: 1, ancho: 2 }]);
  });
});

describe('avisos de secciones', () => {
  const lote = contornoRectangular(40, 30);
  const en = (id: string, x: number, z: number, giro = 0) => ({ id, contorno: contornoDeSeccion({ t: 'rect', ancho: 10, fondo: 6 }, { x, z, giro }) });
  const mesa = (x: number, padre: string | null) =>
    ({ id: 'm', huella: { forma: { t: 'circulo' as const, radio: 1 } }, lugar: { x, z: 0, giro: 0 }, padre });

  test('juntas no están encimadas; cruzadas sí', () => {
    expect(buscarProblemas(lote, [], [en('a', 0, 0), en('b', 10, 0)]).size).toBe(0);
    expect(buscarProblemas(lote, [], [en('a', 0, 0), en('b', 0, 0)]).get('a')?.encimadaCon).toEqual(['b']);
    expect(buscarProblemas(lote, [], [en('a', 0, 0), en('b', 0, 0, 90)]).get('b')?.encimadaCon).toEqual(['a']);
    expect(buscarProblemas(lote, [], [en('a', 18, 0)]).get('a')?.fuera).toBe(true);
  });

  test('una mesa puede estar en su sección, y avisa si se sale', () => {
    expect(buscarProblemas(lote, [mesa(3, 'a')], [en('a', 0, 0)]).size).toBe(0);
    expect(buscarProblemas(lote, [mesa(4.5, 'a')], [en('a', 0, 0)]).get('m')?.fueraDeSeccion).toBe(true);
    expect(buscarProblemas(lote, [mesa(4.5, null)], [en('a', 0, 0)]).size).toBe(0);
  });
});
