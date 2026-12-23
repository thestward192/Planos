import type { Punto } from './tipos';

export interface Lugar extends Punto {
  giro: number;
}

/** Deja un giro en grados entre -180 (sin incluir) y 180. */
export function normalizarGiro(grados: number): number {
  const resto = ((grados % 360) + 360) % 360;
  return resto > 180 ? resto - 360 : resto;
}

/** Pasa un lugar relativo al padre al espacio del padre. Mismo sentido de giro que `rotation.y` en three. */
export function salirDePadre(hijo: Lugar, padre: Lugar): Lugar {
  const rad = (padre.giro * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sen = Math.sin(rad);
  return {
    x: padre.x + hijo.x * cos + hijo.z * sen,
    z: padre.z - hijo.x * sen + hijo.z * cos,
    giro: normalizarGiro(hijo.giro + padre.giro),
  };
}

/** Lugar de un objeto en el terreno, sumando los sectores que lo contienen. */
export function lugarEnTerreno(objetos: Record<string, Lugar & { padre: string | null }>, id: string): Lugar {
  const objeto = objetos[id];
  if (!objeto) throw new Error(`No existe el objeto ${id}`);
  let lugar: Lugar = { x: objeto.x, z: objeto.z, giro: objeto.giro };
  for (let p = objeto.padre; p !== null; ) {
    const padre = objetos[p];
    if (!padre) break;
    lugar = salirDePadre(lugar, padre);
    p = padre.padre;
  }
  return lugar;
}

/** Inverso de `salirDePadre` para un punto: del terreno al espacio del objeto. */
export function entrarA(punto: Punto, lugar: Lugar): Punto {
  const rad = (lugar.giro * Math.PI) / 180;
  const [cos, sen] = [Math.cos(rad), Math.sin(rad)];
  const [dx, dz] = [punto.x - lugar.x, punto.z - lugar.z];
  return { x: dx * cos - dz * sen, z: dx * sen + dz * cos };
}

/** Punto del terreno, visto desde el sector que contiene al objeto. Es lo que se guarda en el documento. */
export function aSuPadre(
  objetos: Record<string, Lugar & { padre: string | null }>,
  id: string,
  punto: Punto,
): Punto {
  const padre = objetos[id]?.padre ?? null;
  return padre === null ? { x: punto.x, z: punto.z } : entrarA(punto, lugarEnTerreno(objetos, padre));
}

export interface Caja {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function cajaDe(puntos: Punto[]): Caja {
  const xs = puntos.map((p) => p.x);
  const zs = puntos.map((p) => p.z);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

export const esquinasDe = ({ minX, maxX, minZ, maxZ }: Caja): Punto[] => [
  { x: minX, z: minZ },
  { x: maxX, z: minZ },
  { x: maxX, z: maxZ },
  { x: minX, z: maxZ },
];

/** Pares de puntos consecutivos, cerrando la figura. */
export const ladosDe = (contorno: Punto[]): [Punto, Punto][] =>
  contorno.map((p, i) => [p, contorno[(i + 1) % contorno.length] ?? p]);

/**
 * Tramos de la recta `eje = valor` que quedan dentro del contorno,
 * medidos en el otro eje. Sirve para figuras con entrantes.
 */
export function tramosDentro(contorno: Punto[], eje: 'x' | 'z', valor: number): [number, number][] {
  const otro = eje === 'x' ? 'z' : 'x';
  // Un solo recorrido sin listas intermedias: con cientos de mesas se llama miles de veces por cambio
  const cortes: number[] = [];
  let a = contorno.at(-1);
  for (const b of contorno) {
    if (a && a[eje] <= valor !== b[eje] <= valor) {
      cortes.push(a[otro] + ((valor - a[eje]) / (b[eje] - a[eje])) * (b[otro] - a[otro]));
    }
    a = b;
  }
  cortes.sort((p, q) => p - q);
  const tramos: [number, number][] = [];
  for (let i = 0; i + 1 < cortes.length; i += 2) tramos.push([cortes[i] ?? 0, cortes[i + 1] ?? 0]);
  return tramos;
}

const distanciaALado = (p: Punto, [a, b]: [Punto, Punto]) => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const largo2 = dx * dx + dz * dz || 1;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / largo2));
  return Math.hypot(p.x - a.x - k * dx, p.z - a.z - k * dz);
};

export const cercaDelBorde = (contorno: Punto[], p: Punto, metros: number): boolean =>
  ladosDe(contorno).some((lado) => distanciaALado(p, lado) < metros);

/** Dentro del contorno o a menos de `margen` metros de su borde. */
export const estaDentro = (contorno: Punto[], p: Punto, margen = 0): boolean =>
  tramosDentro(contorno, 'z', p.z).some(([a, b]) => p.x >= a && p.x <= b) ||
  (margen > 0 && cercaDelBorde(contorno, p, margen));

/** Si el contorno es un rectángulo derecho, su caja; si es de forma libre, null. */
export function rectanguloDe(contorno: Punto[]): Caja | null {
  const derecho = ladosDe(contorno).every(([a, b]) => (a.x === b.x) !== (a.z === b.z));
  return contorno.length === 4 && derecho ? cajaDe(contorno) : null;
}
