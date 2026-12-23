import { current, isDraft } from 'immer';
import {
  nombreDeCopia,
  nuevoId,
  serieDe,
  seriePieza,
  tomarCodigo,
} from '../dominio/codigos';
import { normalizarGiro, salirDePadre } from '../dominio/geometria';
import type { Documento, Objeto, Pieza, Punto, Sector } from '../dominio/tipos';

/** Cambios sobre el documento. Cada función modifica el borrador de Immer que recibe. */

type Automatico = 'id' | 'codigo' | 'clase' | 'padre' | 'giro' | 'bloqueado' | 'oculto';
type Opcional<T> = Omit<T, Automatico> &
  Partial<Pick<Objeto, 'padre' | 'giro' | 'bloqueado' | 'oculto'>>;
export type PiezaNueva = Opcional<Pieza>;
/** `serie` es el comienzo del código: 'VIP' da VIP-A, VIP-B… */
export type SectorNuevo = Opcional<Sector> & { serie?: string };

type Parcial<T> = { [K in keyof T]?: T[K] | undefined };
type Protegido = Exclude<Automatico, 'bloqueado' | 'oculto'> | 'x' | 'z';
type Registros = 'medidas' | 'estilo' | 'opciones' | 'asientos';
/** Se une con lo que ya hay; un valor `undefined` quita esa clave. */
export type CambiosPieza = Parcial<Omit<Pieza, Protegido | Registros>> & {
  medidas?: Parcial<Pieza['medidas']>;
  estilo?: Parcial<Pieza['estilo']>;
  opciones?: Parcial<Pieza['opciones']>;
  asientos?: Parcial<NonNullable<Pieza['asientos']>> | undefined;
};
export type CambiosSector = Parcial<Omit<Sector, Protegido>>;
export type CambiosDocumento = Partial<
  Pick<Documento, 'nombre' | 'tipoLugar' | 'terreno' | 'ambiente' | 'camaras' | 'reglas'>
>;
/** Metros respecto al padre y grados. Lo que no se indica queda igual. */
export interface Movimiento {
  id: string;
  x?: number;
  z?: number;
  giro?: number;
}

/** Immer entrega borradores; para clonar hace falta el objeto real. */
const aPlano = (objeto: Objeto): Objeto => (isDraft(objeto) ? current(objeto) : objeto);

function buscar(doc: Documento, id: string): Objeto {
  const objeto = doc.objetos[id];
  if (!objeto) throw new Error(`No existe el objeto ${id}`);
  return objeto;
}

function buscarPadre(doc: Documento, id: string | null): Sector | null {
  if (id === null) return null;
  const padre = buscar(doc, id);
  if (padre.clase !== 'sector') throw new Error(`${padre.codigo} no es un sector`);
  return padre;
}

const hijosDe = (doc: Documento, id: string) =>
  doc.orden.map((o) => buscar(doc, o)).filter((o) => o.padre === id);

function insertar(doc: Documento, objeto: Objeto) {
  doc.objetos[objeto.id] = objeto;
  doc.orden.push(objeto.id);
}

const BASE = { padre: null, giro: 0, bloqueado: false, oculto: false };

export function agregarPieza(doc: Documento, id: string, datos: PiezaNueva) {
  const padre = buscarPadre(doc, datos.padre ?? null);
  const codigo = tomarCodigo(doc, seriePieza(datos.tipo, padre?.codigo ?? null), 'numeros');
  insertar(doc, { ...BASE, ...datos, id, codigo, clase: 'pieza' });
}

export function agregarSector(doc: Documento, id: string, datos: SectorNuevo) {
  const { serie = 'SEC', ...resto } = datos;
  buscarPadre(doc, datos.padre ?? null);
  const codigo = tomarCodigo(doc, `${serie}-`, 'letras');
  insertar(doc, { ...BASE, ...resto, id, codigo, clase: 'sector' });
}

function unirCambios(destino: Record<string, unknown>, cambios: Record<string, unknown>) {
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor === undefined) Reflect.deleteProperty(destino, clave);
    else destino[clave] = valor;
  }
}

export function cambiarPieza(doc: Documento, id: string, cambios: CambiosPieza) {
  const pieza = buscar(doc, id);
  if (pieza.clase !== 'pieza') throw new Error(`${pieza.codigo} no es una pieza`);
  const { medidas, estilo, opciones, ...resto } = cambios;
  if (medidas) unirCambios(pieza.medidas, medidas);
  if (estilo) unirCambios(pieza.estilo, estilo);
  if (opciones) unirCambios(pieza.opciones, opciones);
  if (resto.asientos) resto.asientos = { ...pieza.asientos, ...resto.asientos };
  unirCambios(pieza, resto);
}

export function cambiarSector(doc: Documento, id: string, cambios: CambiosSector) {
  const sector = buscar(doc, id);
  if (sector.clase !== 'sector') throw new Error(`${sector.codigo} no es un sector`);
  unirCambios(sector, cambios);
}

export function mover(doc: Documento, movimientos: Movimiento[]) {
  for (const { id, x, z, giro } of movimientos) {
    const objeto = buscar(doc, id);
    const antes = { x: objeto.x, z: objeto.z, giro: objeto.giro };
    objeto.x = x ?? objeto.x;
    objeto.z = z ?? objeto.z;
    if (giro !== undefined) objeto.giro = normalizarGiro(giro);
    const cambio = objeto.x !== antes.x || objeto.z !== antes.z || objeto.giro !== antes.giro;
    // Movida a mano dentro de un sector: el llenado automático ya no la toca.
    if (cambio && objeto.clase === 'pieza' && objeto.padre !== null) objeto.fijada = true;
  }
}

/** `hijos` decide qué pasa con lo que hay dentro de un sector. */
export function quitar(doc: Documento, ids: string[], hijos: 'borrar' | 'soltar') {
  for (const id of ids) {
    const objeto = doc.objetos[id];
    if (!objeto) continue; // ya se fue con su sector
    const contenido = hijosDe(doc, id);
    if (hijos === 'borrar') {
      quitar(doc, contenido.map((h) => h.id), 'borrar');
    } else {
      for (const hijo of contenido) {
        Object.assign(hijo, salirDePadre(hijo, objeto), { padre: objeto.padre });
      }
    }
    Reflect.deleteProperty(doc.objetos, id);
    doc.orden = doc.orden.filter((o) => o !== id);
  }
}

/** Copia los objetos con todo su contenido. Devuelve los ids de las copias principales. */
export function duplicar(doc: Documento, ids: string[], desplazamiento: Punto): string[] {
  const elegidos = new Set(ids);
  const vaConSuPadre = (objeto: Objeto) => {
    for (let p = objeto.padre; p !== null; p = buscar(doc, p).padre) if (elegidos.has(p)) return true;
    return false;
  };
  const principales = [...elegidos].map((id) => buscar(doc, id)).filter((o) => !vaConSuPadre(o));

  const copiar = (original: Objeto, cambios: Partial<Punto>, padreNuevo?: Objeto): string => {
    const contenido = hijosDe(doc, original.id);
    const serie =
      padreNuevo && original.clase === 'pieza'
        ? seriePieza(original.tipo, padreNuevo.codigo)
        : serieDe(original);
    const codigo = tomarCodigo(doc, serie, original.clase === 'sector' ? 'letras' : 'numeros');
    const copia: Objeto = {
      ...structuredClone(aPlano(original)),
      ...cambios,
      id: nuevoId(),
      codigo,
      nombre: nombreDeCopia(original.nombre, original.codigo, codigo),
      padre: padreNuevo?.id ?? original.padre,
    };
    insertar(doc, copia);
    for (const hijo of contenido) copiar(hijo, {}, copia);
    return copia.id;
  };
  return principales.map((o) =>
    copiar(o, { x: o.x + desplazamiento.x, z: o.z + desplazamiento.z }),
  );
}

export function reordenar(doc: Documento, id: string, posicion: number) {
  buscar(doc, id);
  const orden = doc.orden.filter((o) => o !== id);
  orden.splice(posicion, 0, id);
  if (orden.some((o, i) => o !== doc.orden[i])) doc.orden = orden;
}
