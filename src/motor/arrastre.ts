import { unirCajas } from '../dominio/alinear';
import type { Caja, Lugar } from '../dominio/geometria';
import { pegar, separaciones, type Separacion, type Tramo } from '../dominio/imanes';
import { redondear } from '../dominio/numeros';
import type { Punto } from '../dominio/tipos';
import type { Movil } from './objetos';

/** Píxeles de pantalla a los que atrae una alineación, a cualquier acercamiento. */
export const PIXELES_IMAN = 8;

export interface Ayudas {
  guias: Tramo[];
  separaciones: Separacion[];
}

/**
 * Un arrastre en curso: dado cuánto se movió el puntero, dice dónde queda cada pieza.
 * `movidas` empieza por la que se agarró. No toca la escena ni el documento.
 */
export function crearArrastre(movidas: Movil[], todos: Movil[], terreno: Caja) {
  const ids = new Set(movidas.map((m) => m.id));
  const inicio = movidas.map((m): { id: string; lugar: Lugar } => ({ id: m.id, lugar: { ...m.lugar } }));
  const agarrada = inicio[0]?.lugar ?? { x: 0, z: 0 };
  const caja = unirCajas(movidas.map((m) => m.caja));
  const quietas = todos.filter((m) => !ids.has(m.id) && !ids.has(m.padre ?? ''));
  const vecinos = quietas.map((m) => m.caja);
  // La distancia de una mesa al escenario ya tiene su propia medida
  const mesaSola = movidas.length === 1 && movidas[0]?.familia === 'mesas';
  const paraSeparar = vecinos.filter((_, i) => !mesaSola || quietas[i]?.familia !== 'escenarios');

  return (corrido: Punto, cuadricula: number, metrosPorPixel: number) => {
    const en = (dx: number, dz: number): Caja => ({
      minX: caja.minX + dx, maxX: caja.maxX + dx, minZ: caja.minZ + dz, maxZ: caja.maxZ + dz,
    });
    const iman = pegar({
      caja: en(corrido.x, corrido.z),
      centro: { x: agarrada.x + corrido.x, z: agarrada.z + corrido.z },
      vecinos: [terreno, ...vecinos],
      cuadricula,
      tolerancia: cuadricula > 0 ? PIXELES_IMAN * metrosPorPixel : 0,
    });
    const dx = corrido.x + iman.dx;
    const dz = corrido.z + iman.dz;
    const lugares = inicio.map(({ id, lugar }) => ({
      id,
      lugar: { x: redondear(lugar.x + dx, 3), z: redondear(lugar.z + dz, 3), giro: lugar.giro },
    }));
    const ayudas: Ayudas = {
      guias: cuadricula > 0 ? iman.guias : [],
      separaciones: separaciones(en(dx, dz), paraSeparar),
    };
    return { lugares, ayudas };
  };
}

export type Arrastre = ReturnType<typeof crearArrastre>;
