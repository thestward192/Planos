import { cajaDe, tramosDentro } from '../geometria';
import type { Punto } from '../tipos';

type Tramo = [number, number];

/** Alto máximo de cada franja, en metros. */
const FRANJA = 0.1;
/** Una figura con pocas esquinas corta las franjas en cada una, y así su área sale exacta. */
const POCAS = 12;

const largo = (tramos: Tramo[]) => tramos.reduce((n, [a, b]) => n + b - a, 0);

function restar(tramos: Tramo[], quita: Tramo[]): Tramo[] {
  return quita.reduce<Tramo[]>((quedan, [desde, hasta]) => quedan.flatMap(([a, b]): Tramo[] => {
    if (hasta <= a || desde >= b) return [[a, b]];
    return [...(desde > a ? [[a, desde] as Tramo] : []), ...(hasta < b ? [[hasta, b] as Tramo] : [])];
  }), tramos);
}

const cruzar = (unos: Tramo[], otros: Tramo[]): Tramo[] => unos.flatMap(([a, b]) => otros.flatMap(([c, d]): Tramo[] => {
  const [desde, hasta] = [Math.max(a, c), Math.min(b, d)];
  return desde < hasta ? [[desde, hasta]] : [];
}));

/**
 * Metros cuadrados de `contorno` que están dentro del terreno y sin nada encima.
 * Suma franjas horizontales, así sirve para cualquier forma y no descuenta dos veces lo que se encima.
 */
export function areaLibre(contorno: Punto[], encima: Punto[][] = [], terreno?: Punto[]): number {
  const caja = cajaDe(contorno);
  const tapan = encima.map((puntos) => ({ puntos, caja: cajaDe(puntos) }))
    .filter(({ caja: c }) => c.minX < caja.maxX && c.maxX > caja.minX && c.minZ < caja.maxZ && c.maxZ > caja.minZ);

  const cortes = new Set([caja.minZ, caja.maxZ]);
  for (const puntos of [contorno, ...(terreno ? [terreno] : []), ...tapan.map((t) => t.puntos)]) {
    const { minZ, maxZ } = cajaDe(puntos);
    for (const z of puntos.length <= POCAS ? puntos.map((p) => p.z) : [minZ, maxZ]) {
      if (z > caja.minZ && z < caja.maxZ) cortes.add(z);
    }
  }
  const orden = [...cortes].sort((a, b) => a - b);

  let area = 0;
  orden.slice(1).forEach((hasta, i) => {
    const desde = orden[i] ?? hasta;
    const n = Math.ceil((hasta - desde) / FRANJA - 1e-9);
    const alto = (hasta - desde) / n;
    for (let j = 0; j < n; j++) {
      const z = desde + (j + 0.5) * alto;
      let tramos = tramosDentro(contorno, 'z', z);
      if (terreno) tramos = cruzar(tramos, tramosDentro(terreno, 'z', z));
      for (const t of tapan) {
        if (t.caja.minZ < z && t.caja.maxZ > z) tramos = restar(tramos, tramosDentro(t.puntos, 'z', z));
      }
      area += largo(tramos) * alto;
    }
  });
  return area;
}

/** Personas de pie que caben. Perdona el redondeo: 1.199,9999 son 1.200. */
export const personasDePie = (area: number, porM2: number): number => Math.floor(area * porM2 + 1e-6);
