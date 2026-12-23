import type { PiezaNueva } from '../estado/acciones';
import banco from './asientos/banco';
import sillon from './asientos/sillon';
import type { DefPieza } from './contrato';
import dj from './escenarios/dj';
import coctelera from './mesas/coctelera';
import cuadrada from './mesas/cuadrada';
import imperial from './mesas/imperial';
import lounge from './mesas/lounge';
import rectangular from './mesas/rectangular';
import redonda from './mesas/redonda';
import reservado from './mesas/reservado';

/** Todas las piezas. Agregar una es crear su archivo y sumarla aquí. */
export const CATALOGO: ReadonlyMap<string, DefPieza> = new Map(
  [dj, redonda, cuadrada, rectangular, imperial, coctelera, lounge, reservado, sillon, banco].map((def) => [def.tipo, def]),
);

/** Datos de una pieza con los valores iniciales del catálogo, lista para `agregarPieza`. */
export function piezaDeCatalogo(tipo: string, datos: Partial<PiezaNueva> = {}): PiezaNueva {
  const def = CATALOGO.get(tipo);
  if (!def) throw new Error(`No existe la pieza ${tipo}`);
  return {
    nombre: def.nombre,
    tipo,
    x: 0,
    z: 0,
    medidas: Object.fromEntries(Object.entries(def.medidas).map(([k, m]) => [k, m.base])),
    estilo: Object.fromEntries(Object.entries(def.estilos).map(([k, [primero]]) => [k, primero])),
    opciones: { ...def.opciones },
    ...(def.asientoBase && { asientos: { ...def.asientoBase } }),
    ...datos,
  };
}
