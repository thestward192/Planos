import type { Caja } from './geometria';
import type { Punto } from './tipos';

export interface Tramo {
  desde: Punto;
  hasta: Punto;
}

interface Movida {
  /** Lo que se mueve, ya en el lugar donde está el puntero. */
  caja: Caja;
  /** Centro de la pieza que se agarró: es el que cae en la cuadrícula. */
  centro: Punto;
  /** Cajas con las que se alinea, incluida la del terreno. */
  vecinos: Caja[];
  /** Metros entre líneas. 0 la apaga. */
  cuadricula: number;
  /** Metros a los que atrae una alineación: 8 px de pantalla al acercamiento actual. */
  tolerancia: number;
}

type Eje = 'x' | 'z';
const orillas = (c: Caja, eje: Eje): [number, number] => (eje === 'x' ? [c.minX, c.maxX] : [c.minZ, c.maxZ]);
const medio = (c: Caja, eje: Eje) => (orillas(c, eje)[0] + orillas(c, eje)[1]) / 2;
const IGUAL = 1e-6;

/** Pares que se pueden alinear: centro con centro y borde con borde. */
function pares(caja: Caja, vecino: Caja, eje: Eje): [propio: number, ajeno: number][] {
  const ajenas = orillas(vecino, eje);
  return [
    [medio(caja, eje), medio(vecino, eje)],
    ...orillas(caja, eje).flatMap((p) => ajenas.map((a): [number, number] => [p, a])),
  ];
}

function alinearEje({ caja, vecinos, tolerancia }: Movida, eje: Eje): number | null {
  let mejor: number | null = null;
  for (const vecino of vecinos) {
    for (const [propio, ajeno] of pares(caja, vecino, eje)) {
      const falta = ajeno - propio;
      if (Math.abs(falta) <= tolerancia && Math.abs(falta) < Math.abs(mejor ?? Infinity)) mejor = falta;
    }
  }
  return mejor;
}

const correrCaja = (c: Caja, dx: number, dz: number): Caja => ({
  minX: c.minX + dx, maxX: c.maxX + dx, minZ: c.minZ + dz, maxZ: c.maxZ + dz,
});

/** Línea que une todo lo que quedó alineado en un mismo valor. */
function guiasDe(caja: Caja, vecinos: Caja[], eje: Eje): Tramo[] {
  const otro: Eje = eje === 'x' ? 'z' : 'x';
  const lineas = new Map<string, { valor: number; min: number; max: number }>();
  for (const vecino of vecinos) {
    for (const [propio, ajeno] of pares(caja, vecino, eje)) {
      if (Math.abs(propio - ajeno) > IGUAL) continue;
      const [a, b] = orillas(vecino, otro);
      const [c, d] = orillas(caja, otro);
      const clave = ajeno.toFixed(4);
      const previa = lineas.get(clave) ?? { valor: ajeno, min: c, max: d };
      lineas.set(clave, { valor: ajeno, min: Math.min(previa.min, a), max: Math.max(previa.max, b) });
    }
  }
  return [...lineas.values()].map(({ valor, min, max }) =>
    eje === 'x'
      ? { desde: { x: valor, z: min }, hasta: { x: valor, z: max } }
      : { desde: { x: min, z: valor }, hasta: { x: max, z: valor } },
  );
}

/** Cuánto correr lo que se mueve para que quede alineado o en la cuadrícula, y las guías que lo explican. */
export function pegar(movida: Movida): { dx: number; dz: number; guias: Tramo[] } {
  const { centro, cuadricula } = movida;
  const aCuadricula = (v: number) => (cuadricula > 0 ? Math.round(v / cuadricula) * cuadricula - v : 0);
  const [porX, porZ] = [alinearEje(movida, 'x'), alinearEje(movida, 'z')];
  const dx = porX ?? aCuadricula(centro.x);
  const dz = porZ ?? aCuadricula(centro.z);
  const caja = correrCaja(movida.caja, dx, dz);
  return {
    dx,
    dz,
    guias: [
      ...(porX === null ? [] : guiasDe(caja, movida.vecinos, 'x')),
      ...(porZ === null ? [] : guiasDe(caja, movida.vecinos, 'z')),
    ],
  };
}

export interface Separacion extends Tramo {
  metros: number;
}

/** Espacio libre hasta el vecino más próximo hacia cada lado. */
export function separaciones(caja: Caja, vecinos: Caja[], maxima = 15): Separacion[] {
  const mejores = new Map<string, Separacion>();
  for (const v of vecinos) {
    for (const eje of ['x', 'z'] as const) {
      const otro: Eje = eje === 'x' ? 'z' : 'x';
      const [a, b] = orillas(caja, eje);
      const [c, d] = orillas(v, eje);
      const [e, f] = orillas(caja, otro);
      const [g, h] = orillas(v, otro);
      const [desde, hasta] = [Math.max(e, g), Math.min(f, h)];
      if (hasta - desde <= IGUAL) continue; // no están uno frente al otro
      const antes = d <= a + IGUAL;
      if (!antes && c < b - IGUAL) continue; // encimados
      const [p, q] = antes ? [d, a] : [b, c];
      const metros = q - p;
      const clave = `${eje}${String(antes)}`;
      if (metros < 0.01 || metros > maxima || metros >= (mejores.get(clave)?.metros ?? Infinity)) continue;
      const m = (desde + hasta) / 2;
      mejores.set(clave, eje === 'x'
        ? { desde: { x: p, z: m }, hasta: { x: q, z: m }, metros }
        : { desde: { x: m, z: p }, hasta: { x: m, z: q }, metros });
    }
  }
  return [...mejores.values()];
}
