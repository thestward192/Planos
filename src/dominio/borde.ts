import { ladosDeForma } from './forma';
import type { Lugar } from './geometria';
import { redondear } from './numeros';
import type { Borde, Entrada, Forma, Punto } from './tipos';

export const ENTRADA = { min: 0.6, max: 10, paso: 0.1, base: 1.2 } as const;

const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);

export const largoDe = (linea: Punto[]): number =>
  linea.slice(1).reduce((suma, p, i) => suma + distancia(linea[i] ?? p, p), 0);

/** Punto a cierta distancia del inicio de la línea. */
function puntoEn(linea: Punto[], metros: number): Punto {
  let falta = metros;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1], linea[i]];
    if (!a || !b) break;
    const largo = distancia(a, b);
    if (falta <= largo) {
      const k = largo > 0 ? Math.max(0, falta) / largo : 0;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
    }
    falta -= largo;
  }
  return linea.at(-1) ?? { x: 0, z: 0 };
}

/** Puntos repartidos parejos en un tramo de la línea, a lo sumo cada `cada` metros. */
function repartir(linea: Punto[], desde: number, hasta: number, cada: number): Punto[] {
  const n = Math.max(1, Math.ceil((hasta - desde) / cada - 1e-6));
  return Array.from({ length: n + 1 }, (_, i) => puntoEn(linea, desde + ((hasta - desde) * i) / n));
}

export const llevaBorde = (borde: Borde, lado: number) => borde.lados === 'todos' || borde.lados.includes(lado);

/** Dónde van los postes: una lista por tramo seguido, sin las entradas. */
export function postesDeBorde(forma: Forma, borde: Borde, cada: number): Punto[][] {
  return ladosDeForma(forma).flatMap((linea, lado) => {
    const largo = largoDe(linea);
    if (!llevaBorde(borde, lado) || largo < 0.05) return [];
    const cortes = borde.entradas.filter((e) => e.lado === lado).sort((a, b) => a.en - b.en);
    const tramos: Punto[][] = [];
    let avance = 0;
    for (const { en, ancho } of cortes) {
      if (en - avance > 0.05) tramos.push(repartir(linea, avance, en, cada));
      avance = Math.max(avance, en + ancho);
    }
    if (largo - avance > 0.05) tramos.push(repartir(linea, avance, largo, cada));
    return tramos;
  });
}

/** Cada entrada como un rectángulo de `fondo` metros sobre su lado, visto desde la sección. */
export function pasosDeEntrada(forma: Forma, { entradas }: Borde, fondo: number): { ancho: number; fondo: number; lugar: Lugar }[] {
  const lados = ladosDeForma(forma);
  return entradas.map(({ lado, en, ancho }) => {
    const linea = lados[lado] ?? [];
    const [a, b] = [puntoEn(linea, en), puntoEn(linea, en + ancho)];
    const giro = (Math.atan2(a.z - b.z, b.x - a.x) * 180) / Math.PI;
    return { ancho, fondo, lugar: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, giro } };
  });
}

/** Deja la entrada dentro de su lado. */
export function ajustarEntrada(forma: Forma, entrada: Entrada): Entrada {
  const largo = largoDe(ladosDeForma(forma)[entrada.lado] ?? []);
  const ancho = Math.min(entrada.ancho, Math.max(ENTRADA.min, largo));
  return { ...entrada, ancho: redondear(ancho), en: redondear(Math.max(0, Math.min(largo - ancho, entrada.en))) };
}

/** Lado y distancia de una forma más cercanos a un punto. */
function masCerca(lineas: Punto[][], p: Punto): { lado: number; en: number } {
  let mejor = { lado: 0, en: 0, lejos: Infinity };
  lineas.forEach((linea, lado) => {
    let avance = 0;
    for (let i = 1; i < linea.length; i++) {
      const [a, b] = [linea[i - 1], linea[i]];
      if (!a || !b) continue;
      const largo = distancia(a, b);
      const k = largo > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / largo ** 2)) : 0;
      const lejos = distancia(p, { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
      if (lejos < mejor.lejos) mejor = { lado, en: avance + largo * k, lejos };
      avance += largo;
    }
  });
  return mejor;
}

/** Al cambiar la forma, los lados con borde y las entradas siguen en su lugar aunque cambie la cantidad de lados. */
export function pasarBorde(borde: Borde, vieja: Forma, nueva: Forma, corrido: Punto): Borde {
  const [antes, despues] = [ladosDeForma(vieja), ladosDeForma(nueva)];
  if (vieja.t === nueva.t && antes.length === despues.length) {
    return { ...borde, entradas: borde.entradas.map((e) => ajustarEntrada(nueva, e)) };
  }
  const medio = (linea: Punto[]) => puntoEn(linea, largoDe(linea) / 2);
  const lados = borde.lados === 'todos' ? borde.lados : despues.flatMap((linea, i) => {
    const { x, z } = medio(linea);
    return llevaBorde(borde, masCerca(antes, { x: x + corrido.x, z: z + corrido.z }).lado) ? [i] : [];
  });
  const entradas = borde.entradas.map((e) => {
    const { x, z } = puntoEn(antes[e.lado] ?? [], e.en + e.ancho / 2);
    const { lado, en } = masCerca(despues, { x: x - corrido.x, z: z - corrido.z });
    return ajustarEntrada(nueva, { lado, en: en - e.ancho / 2, ancho: e.ancho });
  });
  return { ...borde, lados, entradas };
}
