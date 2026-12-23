import { current, isDraft } from 'immer';
import {
  nombreDeCopia,
  nuevoId,
  serieDe,
  seriePieza,
  tomarCodigo,
} from '../dominio/codigos';
import { pasarBorde } from '../dominio/borde';
import { type FormaCorrida, recentrar } from '../dominio/forma';
import { entrarA, lugarEnTerreno, normalizarGiro, salirDePadre } from '../dominio/geometria';
import { redondear } from '../dominio/numeros';
import type { Borde, Documento, Forma, Objeto, Pieza, Punto, Sector } from '../dominio/tipos';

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
  Pick<Documento, 'nombre' | 'tipoLugar' | 'terreno' | 'ambiente' | 'camaras' | 'reglas' | 'moneda'>
>;
/** Metros respecto al padre y grados. Lo que no se indica queda igual. */
export interface Movimiento {
  id: string;
  x?: number;
  z?: number;
  giro?: number;
}

/** Immer entrega borradores; para clonar hace falta el objeto real. */
const aPlanoDe = <T extends Objeto | Forma | Borde>(valor: T): T => (isDraft(valor) ? (current(valor as object) as T) : valor);
const aPlano = (objeto: Objeto): Objeto => aPlanoDe(objeto);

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
  // Cambiada a mano: el llenado ya no la toca. Bloquear u ocultar no es un cambio de la mesa.
  const propio = Object.keys(cambios).some((c) => c !== 'bloqueado' && c !== 'oculto');
  if (pieza.padre !== null && propio && !('fijada' in cambios)) pieza.fijada = true;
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

/**
 * Cambia la forma de una sección. `corrido` es dónde queda su origen, visto desde el anterior.
 * Lo que tiene adentro no se mueve en el terreno.
 */
export function cambiarForma(doc: Documento, id: string, { forma, corrido }: FormaCorrida) {
  const sector = buscar(doc, id);
  if (sector.clase !== 'sector') throw new Error(`${sector.codigo} no es un sector`);
  const r = recentrar(forma);
  const total = { x: corrido.x + r.corrido.x, z: corrido.z + r.corrido.z };
  if (sector.borde) sector.borde = pasarBorde(aPlanoDe(sector.borde), aPlanoDe(sector.contorno), r.forma, total);
  sector.contorno = r.forma;
  const { x, z } = salirDePadre({ ...total, giro: 0 }, sector);
  sector.x = redondear(x, 4);
  sector.z = redondear(z, 4);
  for (const hijo of hijosDe(doc, id)) {
    hijo.x = redondear(hijo.x - total.x, 4);
    hijo.z = redondear(hijo.z - total.z, 4);
  }
}

/** Mete objetos en una sección o los deja sueltos, sin moverlos en el terreno. Su código pasa a ser de ahí. */
export function cambiarPadre(doc: Documento, ids: string[], padre: string | null) {
  const nuevo = buscarPadre(doc, padre);
  for (const id of ids) {
    const objeto = buscar(doc, id);
    if (objeto.padre === padre || objeto.clase !== 'pieza') continue;
    const lugar = lugarEnTerreno(doc.objetos, id);
    const base = nuevo && lugarEnTerreno(doc.objetos, nuevo.id);
    const { x, z } = base ? entrarA(lugar, base) : lugar;
    const codigo = tomarCodigo(doc, seriePieza(objeto.tipo, nuevo?.codigo ?? null), 'numeros');
    objeto.nombre = nombreDeCopia(objeto.nombre, objeto.codigo, codigo);
    Object.assign(objeto, {
      padre, codigo, x: redondear(x, 4), z: redondear(z, 4), giro: normalizarGiro(lugar.giro - (base?.giro ?? 0)),
    });
    if (padre === null) delete objeto.fijada;
    else objeto.fijada = true;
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
    // Una copia suelta dentro de su sección es de la persona, no del llenado
    if (copia.clase === 'pieza' && copia.padre !== null && !padreNuevo) copia.fijada = true;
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
