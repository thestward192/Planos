import { type Caja, cajaDe, cercaDelBorde, estaDentro, ladosDe, type Lugar, rectanguloDe, salirDePadre } from './geometria';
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

/** Círculo de una huella redonda en el terreno, o null. Compararlos es mucho más rápido que comparar figuras. */
function circuloDe({ forma, dz = 0 }: Huella, lugar: Lugar): (Punto & { r: number }) | null {
  return forma.t === 'circulo' ? { ...salirDePadre({ x: 0, z: dz, giro: 0 }, lugar), r: forma.radio } : null;
}

/** Hay menos de `metros` libres entre dos piezas, o están encimadas. */
export function seAcercan(a: Pick<Ocupado, 'huella' | 'lugar'>, b: Pick<Ocupado, 'huella' | 'lugar'>, metros: number): boolean {
  const [ca, cb] = [circuloDe(a.huella, a.lugar), circuloDe(b.huella, b.lugar)];
  if (ca && cb) return Math.hypot(ca.x - cb.x, ca.z - cb.z) < ca.r + cb.r + metros;
  if (!ca && !cb) return seEnciman(bordeDeHuella(a.huella, a.lugar, metros / 2), bordeDeHuella(b.huella, b.lugar, metros / 2));
  const c = ca ?? cb;
  const borde = ca ? bordeDeHuella(b.huella, b.lugar) : bordeDeHuella(a.huella, a.lugar);
  return c !== null && (estaDentro(borde, c) || cercaDelBorde(borde, c, c.r + metros));
}

/** Entre dos secciones queda un paso angosto. Las que se tocan forman una sola zona y no cuentan. */
export function pasoAngosto(a: Punto[], b: Punto[], metros: number): boolean {
  const c = cajaDe(a);
  const amplia = { minX: c.minX - metros, maxX: c.maxX + metros, minZ: c.minZ - metros, maxZ: c.maxZ + metros };
  if (!chocanCajas(amplia, cajaDe(b)) || seccionesEncimadas(a, b)) return false;
  const aMenosDe = (m: number) => sobreElBorde(a).some((p) => cercaDelBorde(b, p, m)) || sobreElBorde(b).some((p) => cercaDelBorde(a, p, m));
  return aMenosDe(metros) && !aMenosDe(0.1);
}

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
    const circulo = circuloDe(huella, lugar);
    const suya = padre ? deSeccion.get(padre) : undefined;
    return { id, borde, caja: cajaDe(borde), suya, circulo };
  });
  type Figura = (typeof figuras)[number];
  const cabeEn = (zona: Punto[], { circulo: c, borde }: Figura) => (c
    ? estaDentro(zona, c) && !cercaDelBorde(zona, c, c.r - 2 * HOLGURA)
    : borde.every((p) => estaDentro(zona, p, HOLGURA)));
  const seTocan = (a: Figura, b: Figura) => (a.circulo && b.circulo
    ? Math.hypot(a.circulo.x - b.circulo.x, a.circulo.z - b.circulo.z) < a.circulo.r + b.circulo.r - 2 * HOLGURA
    : seEnciman(a.borde, b.borde));
  const adentro = (f: Figura) => (terreno
    ? f.caja.minX >= terreno.minX && f.caja.maxX <= terreno.maxX && f.caja.minZ >= terreno.minZ && f.caja.maxZ <= terreno.maxZ
    : cabeEn(contorno, f));
  figuras.forEach((a, i) => {
    if (!adentro(a)) de(a.id).fuera = true;
    if (a.suya?.length && !cabeEn(a.suya, a)) de(a.id).fueraDeSeccion = true;
    for (const b of figuras.slice(i + 1)) {
      if (!chocanCajas(a.caja, b.caja) || !seTocan(a, b)) continue;
      de(a.id).encimadaCon.push(b.id);
      de(b.id).encimadaCon.push(a.id);
    }
  });
  return problemas;
}
