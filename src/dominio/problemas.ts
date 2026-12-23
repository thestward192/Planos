import { type Caja, cajaDe, cercaDelBorde, estaDentro, ladosDe, type Lugar, rectanguloDe } from './geometria';
import { bordeDeHuella, type Huella } from './huella';
import type { Punto } from './tipos';

export interface Ocupado {
  id: string;
  huella: Huella;
  /** En el terreno. */
  lugar: Lugar;
  /** Sección que la contiene. */
  padre?: string | null;
}

export interface SeccionPuesta {
  id: string;
  /** En el terreno. */
  contorno: Punto[];
}

export interface Problema {
  encimadaCon: string[];
  fuera: boolean;
  /** Se sale de su sección. */
  fueraDeSeccion: boolean;
}

/** Lo que se perdona: dos piezas que apenas se tocan no están encimadas. */
const HOLGURA = 0.01;

export const chocanCajas = (a: Caja, b: Caja): boolean =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Dos figuras convexas se enciman si ningún lado de ellas las separa. */
export function seEnciman(a: Punto[], b: Punto[]): boolean {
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

/** Puntos cada medio metro sobre el borde de una figura. */
const sobreElBorde = (contorno: Punto[]): Punto[] => ladosDe(contorno).flatMap(([a, b]) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
  return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }));
});

/** Para figuras de cualquier forma, también con entrantes. Compartir un borde no es encimarse. */
function seccionesEncimadas(a: Punto[], b: Punto[]): boolean {
  if (!chocanCajas(cajaDe(a), cajaDe(b))) return false;
  const entra = (de: Punto[], en: Punto[]) =>
    sobreElBorde(de).some((p) => estaDentro(en, p) && !cercaDelBorde(en, p, 0.03));
  return entra(a, b) || entra(b, a) || a.every((p) => cercaDelBorde(b, p, 0.03));
}

/** Piezas encimadas o fuera del terreno. Es un aviso: nunca impide ponerlas. */
export function buscarProblemas(
  contorno: Punto[], ocupados: Ocupado[], secciones: SeccionPuesta[] = [],
): Map<string, Problema> {
  const problemas = new Map<string, Problema>();
  const de = (id: string) => {
    const problema = problemas.get(id) ?? { encimadaCon: [], fuera: false, fueraDeSeccion: false };
    problemas.set(id, problema);
    return problema;
  };
  const terreno = rectanguloDe(contorno);
  const adentro = (borde: Punto[], c: Caja) =>
    terreno
      ? c.minX >= terreno.minX && c.maxX <= terreno.maxX && c.minZ >= terreno.minZ && c.maxZ <= terreno.maxZ
      : borde.every((p) => estaDentro(contorno, p, HOLGURA));

  const deSeccion = new Map(secciones.map((s) => [s.id, s.contorno]));
  secciones.forEach((a, i) => {
    if (!a.contorno.every((p) => estaDentro(contorno, p, HOLGURA))) de(a.id).fuera = true;
    for (const b of secciones.slice(i + 1)) {
      if (!seccionesEncimadas(a.contorno, b.contorno)) continue;
      de(a.id).encimadaCon.push(b.id);
      de(b.id).encimadaCon.push(a.id);
    }
  });

  const figuras = ocupados.map(({ id, huella, lugar, padre }) => {
    const borde = bordeDeHuella(huella, lugar, -HOLGURA);
    const suya = padre ? deSeccion.get(padre) : undefined;
    return { id, borde, caja: cajaDe(borde), suya };
  });
  figuras.forEach((a, i) => {
    if (!adentro(a.borde, a.caja)) de(a.id).fuera = true;
    if (a.suya?.length && !a.borde.every((p) => estaDentro(a.suya ?? [], p, HOLGURA))) de(a.id).fueraDeSeccion = true;
    for (const b of figuras.slice(i + 1)) {
      if (!chocanCajas(a.caja, b.caja) || !seEnciman(a.borde, b.borde)) continue;
      de(a.id).encimadaCon.push(b.id);
      de(b.id).encimadaCon.push(a.id);
    }
  });
  return problemas;
}
