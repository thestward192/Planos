import type { DefPieza } from '../catalogo/contrato';
import { piezaDeCatalogo } from '../catalogo/indice';
import { ocupadosDe, piezaDeMuestra } from '../catalogo/ocupados';
import { cajaDe } from '../dominio/geometria';
import { primerLugarLibre } from '../dominio/lugarLibre';
import type { AlmacenVivo } from './almacen';

/** Pone una pieza nueva en el primer espacio libre. Nunca lo impide: si no hay, queda encimada. */
export function agregarDelCatalogo(almacen: AlmacenVivo, def: DefPieza): { id: string; cabe: boolean } {
  const { documento, agregarPieza } = almacen.getState();
  const { contorno } = documento.terreno;
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const centro = { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
  // Los escenarios van al fondo del terreno; lo demás, lo más al centro posible
  const inicio = def.familia === 'escenarios' ? { ...centro, z: minZ } : centro;
  const libre = primerLugarLibre(contorno, ocupadosDe(documento), def.huella(piezaDeMuestra(def.tipo)), inicio);
  return { id: agregarPieza({ ...piezaDeCatalogo(def.tipo), ...(libre ?? centro) }), cabe: libre !== null };
}
