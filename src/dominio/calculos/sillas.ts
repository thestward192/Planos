import { REGLAS_BASE } from '../documentoNuevo';

/** Metros del borde de la mesa al centro de la silla. */
export const BORDE_A_SILLA = 0.3;
/** Metros del borde de la mesa a donde termina el espacio de quien se sienta. */
export const BORDE_A_ESPALDA = 0.85;

export const radioDeSillas = (diametro: number) => diametro / 2 + BORDE_A_SILLA;

/** Cuántas sillas caben alrededor de una mesa redonda. */
export const sillasQueCaben = (diametro: number, espacio = REGLAS_BASE.espacioSilla) =>
  Math.floor((2 * Math.PI * radioDeSillas(diametro)) / espacio);

/** Puesto respecto al centro de la mesa. Con giro 0 la persona mira a -Z. */
export interface Puesto {
  x: number;
  z: number;
  giro: number;
}

export interface Reparto {
  atras: number;
  adelante: number;
  izquierda: number;
  derecha: number;
}

/** Ancho real de una silla: con menos, dos vecinas se tocan. */
const ANCHO_SILLA = 0.64;
/** Entre los dos extremos, lo que las sillas pueden sobresalir del lado de la mesa. */
const SOBRESALE = 0.2;

/**
 * Cuántas sillas van en cada lado de una mesa rectangular. Primero se llenan los lados largos
 * y después las cabeceras; en una cuadrada, una por lado.
 */
export function repartirSillas(ancho: number, fondo: number, cantidad: number, espacio = REGLAS_BASE.espacioSilla): Reparto {
  const caben = (lado: number) => Math.floor((lado + SOBRESALE) / espacio + 1e-6);
  const [aLoAncho, aLoFondo] = [caben(ancho), caben(fondo)];
  const r: Reparto = { atras: 0, adelante: 0, izquierda: 0, derecha: 0 };
  const largos: (keyof Reparto)[] = ['atras', 'adelante'];
  const cabeceras: (keyof Reparto)[] = ['izquierda', 'derecha'];
  const vueltas = aLoAncho === aLoFondo ? [[...largos, ...cabeceras]] : aLoAncho > aLoFondo ? [largos, cabeceras] : [cabeceras, largos];
  let faltan = cantidad;
  for (const lados of vueltas) {
    const tope = largos.includes(lados[0] ?? 'atras') ? aLoAncho : aLoFondo;
    for (let fila = 0; fila < tope; fila++) {
      for (const lado of lados) {
        if (faltan <= 0) return r;
        r[lado]++;
        faltan--;
      }
    }
  }
  return r;
}

/** Puestos alrededor de una mesa rectangular. */
export function puestosEnRectangulo(ancho: number, fondo: number, cantidad: number, espacio?: number): Puesto[] {
  const { atras, adelante, izquierda, derecha } = repartirSillas(ancho, fondo, cantidad, espacio);
  const enLado = (n: number, largo: number, aPuesto: (corre: number) => Puesto) => {
    const paso = Math.max(largo / n, ANCHO_SILLA);
    return Array.from({ length: n }, (_, i) => aPuesto((i - (n - 1) / 2) * paso));
  };
  const [x, z] = [ancho / 2 + BORDE_A_SILLA, fondo / 2 + BORDE_A_SILLA];
  return [
    ...enLado(atras, ancho, (c) => ({ x: c, z, giro: 0 })),
    ...enLado(adelante, ancho, (c) => ({ x: c, z: -z, giro: 180 })),
    ...enLado(izquierda, fondo, (c) => ({ x: -x, z: c, giro: 270 })),
    ...enLado(derecha, fondo, (c) => ({ x, z: c, giro: 90 })),
  ];
}
