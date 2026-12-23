import { cajaDe, esquinasDe, ladosDe, rectanguloDe } from './geometria';
import { redondear } from './numeros';
import type { Punto } from './tipos';

/** Límites del terreno, en metros por lado. */
export const TERRENO = { min: 5, max: 200, paso: 0.5 } as const;
const LADO_MINIMO = 0.5;

const area2 = (contorno: Punto[]) => ladosDe(contorno).reduce((suma, [a, b]) => suma + a.x * b.z - b.x * a.z, 0);
const lado = (a: Punto, b: Punto, c: Punto) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
const largo = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);

/** `p` está en la misma recta que el tramo; dice si cae dentro de él. */
const enTramo = (a: Punto, b: Punto, p: Punto) =>
  Math.min(a.x, b.x) <= p.x && p.x <= Math.max(a.x, b.x) && Math.min(a.z, b.z) <= p.z && p.z <= Math.max(a.z, b.z);

function seTocan([a, b]: [Punto, Punto], [c, d]: [Punto, Punto]): boolean {
  const [p, q, r, s] = [lado(a, b, c), lado(a, b, d), lado(c, d, a), lado(c, d, b)];
  if (p * q < 0 && r * s < 0) return true;
  return (p === 0 && enTramo(a, b, c)) || (q === 0 && enTramo(a, b, d)) ||
    (r === 0 && enTramo(c, d, a)) || (s === 0 && enTramo(c, d, b));
}

/** Si dos lados que no son vecinos se tocan. */
export function seCruza(contorno: Punto[]): boolean {
  const lados = ladosDe(contorno);
  return lados.some((a, i) =>
    lados.some((b, j) => j > i + 1 && !(i === 0 && j === lados.length - 1) && seTocan(a, b)));
}

/** Forma que sirve de terreno: sin cruces, sin lados diminutos y dentro de los límites. */
export function contornoValido(contorno: Punto[], limites: { min: number; max: number } = TERRENO): boolean {
  if (contorno.length < 3 || seCruza(contorno)) return false;
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const tamanos = [maxX - minX, maxZ - minZ];
  return tamanos.every((t) => t >= limites.min && t <= limites.max) &&
    ladosDe(contorno).every(([a, b]) => largo(a, b) >= LADO_MINIMO) &&
    Math.abs(area2(contorno)) / 2 >= 0.5;
}

export const moverVertice = (contorno: Punto[], indice: number, { x, z }: Punto): Punto[] =>
  contorno.map((p, i) => (i === indice ? { x: redondear(x), z: redondear(z) } : p));

/** Agrega una esquina en el lado que empieza en `indice`. La nueva queda en `indice + 1`. */
export const agregarVertice = (contorno: Punto[], indice: number, punto: Punto): Punto[] =>
  contorno.toSpliced(indice + 1, 0, punto);

/** Null si ya no se puede quitar: quedan tres, o la forma se cruzaría. */
export function quitarVertice(contorno: Punto[], indice: number, limites?: { min: number; max: number }): Punto[] | null {
  const nuevo = contorno.toSpliced(indice, 1);
  return contornoValido(nuevo, limites) ? nuevo : null;
}

/** Cambia el largo de un lado moviendo la esquina donde termina. Null si la forma se cruzaría. */
export function ponerLargo(
  contorno: Punto[], indice: number, metros: number, limites?: { min: number; max: number },
): Punto[] | null {
  const [a, b] = ladosDe(contorno)[indice] ?? [];
  if (!a || !b) return null;
  const k = metros / largo(a, b);
  const nuevo = moverVertice(contorno, (indice + 1) % contorno.length, { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
  return contornoValido(nuevo, limites) ? nuevo : null;
}

/** Rectángulo con ese centro. */
export const contornoDeCaja = (centro: Punto, ancho: number, fondo: number): Punto[] => esquinasDe({
  minX: centro.x - ancho / 2, maxX: centro.x + ancho / 2, minZ: centro.z - fondo / 2, maxZ: centro.z + fondo / 2,
});

/** Cambia las medidas de un terreno rectangular sin mover su centro. Null si es de forma libre. */
export function terrenoConMedidas(contorno: Punto[], medidas: { ancho?: number; fondo?: number }): Punto[] | null {
  const caja = rectanguloDe(contorno);
  if (!caja) return null;
  const centro = { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };
  return contornoDeCaja(centro, medidas.ancho ?? caja.maxX - caja.minX, medidas.fondo ?? caja.maxZ - caja.minZ);
}

export interface LadoMedido {
  desde: Punto;
  hasta: Punto;
  medio: Punto;
  largo: number;
  /** Hacia afuera de la figura; mide 1. */
  afuera: Punto;
}

export function ladosMedidos(contorno: Punto[]): LadoMedido[] {
  const sentido = Math.sign(area2(contorno)) || 1;
  return ladosDe(contorno).map(([desde, hasta]) => {
    const metros = largo(desde, hasta) || 1;
    return {
      desde,
      hasta,
      medio: { x: (desde.x + hasta.x) / 2, z: (desde.z + hasta.z) / 2 },
      largo: metros,
      afuera: { x: (sentido * (hasta.z - desde.z)) / metros, z: (sentido * (desde.x - hasta.x)) / metros },
    };
  });
}
