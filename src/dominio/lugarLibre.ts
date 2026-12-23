import { type Caja, cajaDe, estaDentro, type Lugar } from './geometria';
import { bordeDeHuella, type Huella } from './huella';
import type { Punto } from './tipos';

/** Separación entre los lugares que se prueban, en metros. */
const PASO = 0.5;

const chocan = (a: Caja, b: Caja) =>
  a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/**
 * Lugar libre más cercano a `cerca` donde cabe la huella completa dentro del terreno.
 * Compara rectángulos que envuelven cada pieza, así que puede dejar un poco de más. Null si no cabe.
 */
export function primerLugarLibre(
  contorno: Punto[],
  ocupados: { huella: Huella; lugar: Lugar }[],
  huella: Huella,
  cerca: Punto,
  giro = 0,
): Punto | null {
  const terreno = cajaDe(contorno);
  const cajas = ocupados.map((o) => cajaDe(bordeDeHuella(o.huella, o.lugar)));
  const propia = cajaDe(bordeDeHuella(huella, { x: 0, z: 0, giro }));
  // En terrenos enormes se prueban menos lugares, para que responda al instante.
  const paso = Math.max(PASO, (terreno.maxX - terreno.minX) / 100, (terreno.maxZ - terreno.minZ) / 100);

  const lugares: (Punto & { lejos: number })[] = [];
  const desde = (min: number, centro: number) => centro - Math.floor((centro - min) / paso) * paso;
  for (let x = desde(terreno.minX, cerca.x); x <= terreno.maxX; x += paso) {
    for (let z = desde(terreno.minZ, cerca.z); z <= terreno.maxZ; z += paso) {
      lugares.push({ x, z, lejos: Math.hypot(x - cerca.x, z - cerca.z) });
    }
  }
  lugares.sort((a, b) => a.lejos - b.lejos);

  for (const { x, z } of lugares) {
    const caja = { minX: propia.minX + x, maxX: propia.maxX + x, minZ: propia.minZ + z, maxZ: propia.maxZ + z };
    if (cajas.some((c) => chocan(c, caja))) continue;
    const esquinas = [caja.minX, caja.maxX].flatMap((ex) => [caja.minZ, caja.maxZ].map((ez) => ({ x: ex, z: ez })));
    // El margen mínimo acepta una pieza justo contra el borde.
    if (esquinas.every((e) => estaDentro(contorno, e, 0.001))) return { x, z };
  }
  return null;
}
