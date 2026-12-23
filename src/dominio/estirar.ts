import { entrarA, type Lugar, salirDePadre } from './geometria';
import { redondear } from './numeros';
import type { Punto } from './tipos';

export interface Limite {
  min: number;
  max: number;
  /** La medida cae en múltiplos de esto. 0 la deja libre, al centímetro. */
  paso: number;
}

/** Qué lado o esquina se agarró: -1, 0 o 1 en cada eje, visto desde la pieza. */
export interface Lado {
  x: -1 | 0 | 1;
  z: -1 | 0 | 1;
}

export interface Rectangulo {
  ancho: number;
  fondo: number;
  lugar: Lugar;
}

/** Lleva una medida a su paso sin salirse de los límites. */
export function ajustarMedida(valor: number, { min, max, paso }: Limite): number {
  const enPaso = paso > 0 ? Math.round(valor / paso) * paso : valor;
  return redondear(Math.min(max, Math.max(min, enPaso)));
}

/**
 * Estira un rectángulo, girado o no, corriendo un lado o una esquina.
 * El lado opuesto queda quieto. `corrido` son metros en el terreno.
 */
export function estirarRectangulo(
  { ancho, fondo, lugar }: Rectangulo,
  lado: Lado,
  corrido: Punto,
  limites: { ancho: Limite; fondo: Limite },
  conservarProporcion = false,
): Rectangulo {
  const d = entrarA(corrido, { x: 0, z: 0, giro: lugar.giro });
  let nuevoAncho = lado.x === 0 ? ancho : ajustarMedida(ancho + lado.x * d.x, limites.ancho);
  let nuevoFondo = lado.z === 0 ? fondo : ajustarMedida(fondo + lado.z * d.z, limites.fondo);
  if (conservarProporcion && lado.x !== 0 && lado.z !== 0) {
    const [porX, porZ] = [(ancho + lado.x * d.x) / ancho, (fondo + lado.z * d.z) / fondo];
    const pedida = Math.abs(porX - 1) > Math.abs(porZ - 1) ? porX : porZ;
    // La que llega primero a su límite frena a las dos
    const min = Math.max(limites.ancho.min / ancho, limites.fondo.min / fondo);
    const max = Math.min(limites.ancho.max / ancho, limites.fondo.max / fondo);
    const escala = Math.min(max, Math.max(min, pedida));
    nuevoAncho = redondear(ancho * escala);
    nuevoFondo = redondear(fondo * escala);
  }
  const centro = salirDePadre(
    { x: (lado.x * (nuevoAncho - ancho)) / 2, z: (lado.z * (nuevoFondo - fondo)) / 2, giro: 0 },
    lugar,
  );
  return {
    ancho: nuevoAncho,
    fondo: nuevoFondo,
    lugar: { x: redondear(centro.x, 4), z: redondear(centro.z, 4), giro: lugar.giro },
  };
}

/** Giro con el que el fondo de la pieza apunta hacia `punto`. `paso` en grados. */
export function giroHacia(centro: Punto, punto: Punto, paso: number): number {
  const grados = (Math.atan2(centro.x - punto.x, centro.z - punto.z) * 180) / Math.PI;
  return redondear(Math.round(grados / paso) * paso);
}
