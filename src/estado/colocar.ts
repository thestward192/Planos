import type { DefPieza } from '../catalogo/contrato';
import { CATALOGO, piezaDeCatalogo } from '../catalogo/indice';
import { cajaDe, lugarEnTerreno } from '../dominio/geometria';
import { primerLugarLibre } from '../dominio/lugarLibre';
import type { Documento, Pieza, Punto } from '../dominio/tipos';
import type { AlmacenVivo } from './almacen';

function ocupados(doc: Documento) {
  return Object.values(doc.objetos).flatMap((o) => {
    const def = o.clase === 'pieza' ? CATALOGO.get(o.tipo) : undefined;
    return def && o.clase === 'pieza' ? [{ huella: def.huella(o), lugar: lugarEnTerreno(doc.objetos, o.id) }] : [];
  });
}

/** Los escenarios van al fondo del terreno; lo demás, lo más al centro posible. */
function dondeEmpezar(doc: Documento, def: DefPieza): Punto {
  const { minX, maxX, minZ, maxZ } = cajaDe(doc.terreno.contorno);
  return { x: (minX + maxX) / 2, z: def.familia === 'escenarios' ? minZ : (minZ + maxZ) / 2 };
}

/** Pone una pieza nueva en el primer espacio libre. Nunca lo impide: si no hay, queda encimada. */
export function agregarDelCatalogo(almacen: AlmacenVivo, def: DefPieza): { id: string; cabe: boolean } {
  const { documento, agregarPieza } = almacen.getState();
  const datos = piezaDeCatalogo(def.tipo);
  const muestra: Pieza = {
    ...datos, id: '', codigo: '', clase: 'pieza', padre: null, giro: 0, bloqueado: false, oculto: false,
  };
  const inicio = dondeEmpezar(documento, def);
  const libre = primerLugarLibre(documento.terreno.contorno, ocupados(documento), def.huella(muestra), inicio);
  const centro = dondeEmpezar(documento, { ...def, familia: 'mesas' });
  return { id: agregarPieza({ ...datos, ...(libre ?? centro) }), cabe: libre !== null };
}

/** Duplica una pieza al lado de la original, donde no choque. Devuelve el id de la copia. */
export function duplicarAlLado(almacen: AlmacenVivo, pieza: Pieza): string {
  const { documento, duplicar } = almacen.getState();
  const def = CATALOGO.get(pieza.tipo);
  // Dentro de un sector las posiciones son relativas: se usa el corrimiento normal.
  const libre =
    def && pieza.padre === null
      ? primerLugarLibre(documento.terreno.contorno, ocupados(documento), def.huella(pieza), pieza, pieza.giro)
      : null;
  const [copia = pieza.id] = duplicar([pieza.id], libre ? { x: libre.x - pieza.x, z: libre.z - pieza.z } : undefined);
  return copia;
}
