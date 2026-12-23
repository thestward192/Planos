import { describe, expect, test } from 'vitest';
import { puntosDeForma } from '../forma';
import { cercaDelBorde, estaDentro, type Lugar } from '../geometria';
import type { Forma } from '../tipos';
import { llenar, type PedidoDeLlenado } from './llenado';

/** Mesa de 1,5 m sin cordón: huella de 3,2 m. */
const RADIO = 1.6;
const base: PedidoDeLlenado = {
  forma: { t: 'rect', ancho: 12, fondo: 10 },
  huella: { forma: { t: 'circulo', radio: RADIO } },
  patron: 'cuadricula', separacion: 0, margen: 0, cantidad: Infinity, ocupados: [], escenario: null, orientar: false,
};
const con = (cambios: Partial<PedidoDeLlenado>) => llenar({ ...base, ...cambios });

/** Ninguna encimada ni afuera, con su pasillo y su margen. */
function revisar(lugares: Lugar[], { forma, separacion, margen }: Pick<PedidoDeLlenado, 'forma' | 'separacion' | 'margen'>) {
  const contorno = puntosDeForma(forma);
  lugares.forEach((a, i) => {
    expect(estaDentro(contorno, a)).toBe(true);
    expect(cercaDelBorde(contorno, a, RADIO + margen - 1e-4)).toBe(false);
    for (const b of lugares.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2 * RADIO + separacion - 1e-4);
  });
}

test('casos de docs/CALCULOS.md', () => {
  expect(con({}).lugares).toHaveLength(9);
  expect(con({ separacion: 0.6 }).lugares).toHaveLength(6);
});

test('la cuadrícula queda centrada y empieza al fondo, de izquierda a derecha', () => {
  const { lugares } = con({ separacion: 0.6 });
  expect(lugares.reduce((n, p) => n + p.x, 0)).toBeCloseTo(0);
  expect(lugares.reduce((n, p) => n + p.z, 0)).toBeCloseTo(0);
  expect(lugares.map((p) => [Math.sign(Math.round(p.x)), Math.sign(p.z)])).toEqual([[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]);
});

const FORMAS: Record<string, Forma> = {
  rectangular: { t: 'rect', ancho: 20, fondo: 14 },
  circular: { t: 'circulo', radio: 9 },
  'en arco': { t: 'arco', radioInt: 8, radioExt: 18, desde: -50, hasta: 50 },
  'libre en L': { t: 'libre', puntos: [{ x: -9, z: -8 }, { x: 9, z: -8 }, { x: 9, z: -1 }, { x: 0, z: -1 }, { x: 0, z: 8 }, { x: -9, z: 8 }] },
  'libre en diagonal': { t: 'libre', puntos: [{ x: -10, z: -6 }, { x: 8, z: -9 }, { x: 11, z: 5 }, { x: -4, z: 9 }] },
};
describe.each(Object.entries(FORMAS))('forma %s', (_, forma) => {
  test.each(['cuadricula', 'intercalado', 'curva'] as const)('%s: varias mesas y todas bien puestas', (patron) => {
    const datos = { forma, separacion: 0.6, margen: 0.5 };
    const { lugares, caben } = con({ ...datos, patron, escenario: { x: 0, z: -20 } });
    expect(caben).toBeGreaterThanOrEqual(5);
    expect(lugares).toHaveLength(caben);
    revisar(lugares, datos);
  });
});

test('cantidad exacta: las más cercanas al escenario, y la última fila al centro', () => {
  const { lugares, caben } = con({ cantidad: 4, escenario: { x: 0, z: -15 } });
  expect(caben).toBe(9);
  expect(lugares.map((p) => Math.round(p.z))).toEqual([-3, -3, -3, 0]);
  expect(lugares[3]?.x).toBeCloseTo(0);
  // Con el escenario al otro lado, empieza por allá
  expect(con({ cantidad: 1, escenario: { x: 0, z: 15 } }).lugares[0]?.z).toBeCloseTo(3.2);
  expect(con({ cantidad: 20 })).toMatchObject({ caben: 9 });
});

test('deja libre lo que ya está puesto', () => {
  const fija = { huella: base.huella, lugar: { x: 0, z: 0, giro: 0 } };
  const { lugares } = con({ ocupados: [fija] });
  expect(lugares).toHaveLength(8);
  revisar([...lugares, fija.lugar], base);
  const escenario = { huella: { forma: { t: 'rect' as const, ancho: 12, fondo: 3 } }, lugar: { x: 0, z: -5, giro: 0 } };
  expect(con({ ocupados: [escenario] }).lugares).toHaveLength(6);
});

test('mirar al escenario gira cada mesa hacia él', () => {
  const { lugares } = con({ orientar: true, escenario: { x: 0, z: -3.2 } });
  const giros = lugares.map((p) => [Math.round(p.x), Math.round(p.z), Math.round(p.giro)]);
  expect(giros).toContainEqual([0, 0, 0]);
  expect(giros).toContainEqual([3, -3, 90]);
  expect(giros).toContainEqual([-3, 0, -45]);
});

test('mesas rectangulares giradas tampoco se enciman', () => {
  const { lugares } = con({
    forma: { t: 'rect', ancho: 20, fondo: 20 }, huella: { forma: { t: 'rect', ancho: 3, fondo: 2 } },
    separacion: 0.2, orientar: true, escenario: { x: 0, z: -12 },
  });
  expect(lugares.length).toBeGreaterThan(10);
});

test('una sección donde no entra ninguna', () => {
  expect(con({ forma: { t: 'rect', ancho: 2, fondo: 2 } })).toEqual({ lugares: [], caben: 0 });
  expect(con({ forma: { t: 'circulo', radio: 1 }, patron: 'curva' }).caben).toBe(0);
});

test('una sección enorme responde rápido', () => {
  const inicio = performance.now();
  for (const patron of ['cuadricula', 'intercalado', 'curva'] as const) con({ patron, forma: { t: 'circulo', radio: 50 }, cantidad: 300 });
  expect(performance.now() - inicio).toBeLessThan(1500);
});
