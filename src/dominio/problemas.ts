import { type Caja, cajaDe, estaDentro, ladosDe, type Lugar, rectanguloDe } from './geometria';
import { bordeDeHuella, type Huella } from './huella';
import type { Punto } from './tipos';

export interface Ocupado {
  id: string;
  huella: Huella;
  /** En el terreno. */
  lugar: Lugar;
}

export interface Problema {
  encimadaCon: string[];
  fuera: boolean;
}

/** Lo que se perdona: dos piezas que apenas se tocan no están encimadas. */
const HOLGURA = 0.01;

export const chocanCajas = (a: Caja, b: Caja): boolean =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Dos figuras convexas se enciman si ningún lado de ellas las separa. */
function seEnciman(a: Punto[], b: Punto[]): boolean {
  return [...ladosDe(a), ...ladosDe(b)].every(([p, q]) => {
    const [nx, nz] = [q.z - p.z, p.x - q.x];
    const rango = (puntos: Punto[]) => {
      let [min, max] = [Infinity, -Infinity];
      for (const { x, z } of puntos) {
        const d = x * nx + z * nz;
        min = Math.min(min, d);
        max = Math.max(max, d);
      }
      return [min, max] as const;
    };
    const [minA, maxA] = rango(a);
    const [minB, maxB] = rango(b);
    return maxA > minB && maxB > minA;
  });
}

/** Piezas encimadas o fuera del terreno. Es un aviso: nunca impide ponerlas. */
export function buscarProblemas(contorno: Punto[], ocupados: Ocupado[]): Map<string, Problema> {
  const problemas = new Map<string, Problema>();
  const de = (id: string) => {
    const problema = problemas.get(id) ?? { encimadaCon: [], fuera: false };
    problemas.set(id, problema);
    return problema;
  };
  const terreno = rectanguloDe(contorno);
  const adentro = (borde: Punto[], c: Caja) =>
    terreno
      ? c.minX >= terreno.minX && c.maxX <= terreno.maxX && c.minZ >= terreno.minZ && c.maxZ <= terreno.maxZ
      : borde.every((p) => estaDentro(contorno, p, HOLGURA));

  const figuras = ocupados.map(({ id, huella, lugar }) => {
    const borde = bordeDeHuella(huella, lugar, -HOLGURA);
    return { id, borde, caja: cajaDe(borde) };
  });
  figuras.forEach((a, i) => {
    if (!adentro(a.borde, a.caja)) de(a.id).fuera = true;
    for (const b of figuras.slice(i + 1)) {
      if (!chocanCajas(a.caja, b.caja) || !seEnciman(a.borde, b.borde)) continue;
      de(a.id).encimadaCon.push(b.id);
      de(b.id).encimadaCon.push(a.id);
    }
  });
  return problemas;
}
