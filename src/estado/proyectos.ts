import { Dexie, liveQuery, type Table } from 'dexie';
import { nuevoId } from '../dominio/codigos';
import { migrar, type ResultadoAbrir } from '../dominio/migrar';
import type { Documento } from '../dominio/tipos';
import { borrarRescate, leerRescate } from './rescate';

/** Lo que muestra la lista, sin tener que leer cada documento. */
export interface Ficha {
  id: string;
  nombre: string;
  /** Sube en uno con cada guardado. Sirve para notar que otra pestaña guardó antes. */
  revision: number;
  actualizado: number;
  miniatura?: string;
  /** Cuándo se eliminó. Se borra de verdad unos días después. */
  eliminado?: number;
}

export type Guardado =
  | { ok: true; revision: number }
  /** `cambio`: otra pestaña guardó antes. `eliminado`: ya no está. No se escribió nada. */
  | { ok: false; motivo: 'cambio' | 'eliminado' };

export type Abierto =
  | { estado: 'listo'; documento: Documento; revision: number; recuperado?: string }
  /** No pasó la revisión. `texto` es lo guardado tal cual, para no perderlo. */
  | { estado: 'danado'; texto: string }
  | { estado: 'falta' };

const DIAS_ELIMINADO = 7;
const UN_DIA = 86_400_000;

const db = new Dexie('disenador-eventos') as Dexie & {
  proyectos: Table<Ficha, string>;
  documentos: Table<{ id: string; documento: unknown }, string>;
};
db.version(1).stores({ proyectos: 'id', documentos: 'id' });

/** Proyectos que no se pudieron guardar al crearlos: se pueden usar mientras la página siga abierta. */
const sinGuardar = new Map<string, Documento>();

const enTransaccion = <T>(accion: () => Promise<T>) => db.transaction('rw', db.proyectos, db.documentos, accion);

/** `base` es la revisión de la que se partió; 0 si nunca se guardó. */
export async function guardar(documento: Documento, base: number): Promise<Guardado> {
  try {
    const r = await escribir(documento, base);
    sinGuardar.delete(documento.id);
    return r;
  } catch (error) {
    if (base === 0) sinGuardar.set(documento.id, documento);
    throw error;
  }
}

const escribir = (documento: Documento, base: number): Promise<Guardado> =>
  enTransaccion(async (): Promise<Guardado> => {
    const { id, nombre } = documento;
    const ficha = await db.proyectos.get(id);
    if (ficha ? ficha.eliminado !== undefined : base > 0) return { ok: false, motivo: 'eliminado' };
    if (ficha && ficha.revision !== base) return { ok: false, motivo: 'cambio' };
    const revision = base + 1;
    await db.documentos.put({ id, documento });
    await db.proyectos.put({ ...ficha, id, nombre, revision, actualizado: Date.now() });
    return { ok: true, revision };
  });

/** Guarda un proyecto nuevo y da su id. Si el navegador no deja guardar, igual se puede abrir. */
export async function crear(documento: Documento): Promise<string> {
  try {
    await guardar(documento, 0);
    // Pide al navegador que no borre los proyectos cuando le falte espacio
    void navigator.storage.persist().catch(() => false);
  } catch (error) {
    console.warn(error);
  }
  return documento.id;
}

/** El mismo contenido como otro proyecto. */
export const crearCopia = (documento: Documento, nombre: string) => crear({ ...documento, id: nuevoId(), nombre });

export async function abrir(id: string, nombreRecuperado: (nombre: string) => string): Promise<Abierto> {
  const enMemoria = sinGuardar.get(id);
  if (enMemoria) return { estado: 'listo', documento: enMemoria, revision: 0 };
  const [ficha, fila] = await Promise.all([db.proyectos.get(id), db.documentos.get(id)]);
  if (!ficha || !fila || ficha.eliminado !== undefined) return { estado: 'falta' };
  const leido = migrar(fila.documento);
  const rescate = leerRescate(id);
  const { revision } = ficha;

  if (rescate) {
    if (rescate.revision === revision) {
      const r = await guardar(rescate.documento, revision);
      if (r.ok) {
        borrarRescate(id);
        return { estado: 'listo', documento: rescate.documento, revision: r.revision };
      }
    } else if (JSON.stringify(rescate.documento) !== JSON.stringify(fila.documento)) {
      // Otra pestaña guardó después: lo que quedó sin guardar pasa a ser otro proyecto
      const recuperado = nombreRecuperado(rescate.documento.nombre);
      await guardar({ ...rescate.documento, id: nuevoId(), nombre: recuperado }, 0);
      borrarRescate(id);
      if (leido.ok) return { estado: 'listo', documento: leido.documento, revision, recuperado };
    } else {
      borrarRescate(id);
    }
  }
  return leido.ok
    ? { estado: 'listo', documento: leido.documento, revision }
    : { estado: 'danado', texto: JSON.stringify(fila.documento) };
}

/** Lo guardado tal cual, aunque esté dañado. */
export async function leerTexto(id: string): Promise<string | null> {
  const fila = await db.documentos.get(id);
  return fila ? JSON.stringify(fila.documento) : null;
}

export async function duplicar(id: string, nombre: string): Promise<ResultadoAbrir | null> {
  const [ficha, fila] = await Promise.all([db.proyectos.get(id), db.documentos.get(id)]);
  if (!fila) return null;
  const leido = migrar(fila.documento);
  if (leido.ok) {
    const copia = { ...leido.documento, id: nuevoId(), nombre };
    await guardar(copia, 0);
    if (ficha?.miniatura) await ponerMiniatura(copia.id, ficha.miniatura);
  }
  return leido;
}

/** Cuenta como un cambio: si está abierto en otra pestaña, ahí también se ve. */
export const renombrar = (id: string, nombre: string) =>
  enTransaccion(async () => {
    const [ficha, fila] = await Promise.all([db.proyectos.get(id), db.documentos.get(id)]);
    if (!ficha) return;
    if (typeof fila?.documento === 'object') await db.documentos.put({ id, documento: { ...fila.documento, nombre } });
    await db.proyectos.put({ ...ficha, nombre, revision: ficha.revision + 1, actualizado: Date.now() });
  });

export const eliminar = (id: string) => db.proyectos.update(id, { eliminado: Date.now() });

export const recuperar = (id: string) =>
  db.proyectos.where('id').equals(id).modify((ficha) => { delete ficha.eliminado; });

/** No cambia la revisión: la miniatura no es parte del diseño. */
export const ponerMiniatura = (id: string, miniatura: string) => db.proyectos.update(id, { miniatura });

/** Quita de verdad los eliminados hace más de una semana. */
export const limpiarEliminados = () =>
  enTransaccion(async () => {
    const limite = Date.now() - DIAS_ELIMINADO * UN_DIA;
    const viejos = (await db.proyectos.toArray()).filter((p) => (p.eliminado ?? Infinity) < limite).map((p) => p.id);
    await Promise.all([db.proyectos.bulkDelete(viejos), db.documentos.bulkDelete(viejos)]);
  });

/** La lista al día, del más reciente al más viejo. Avisa también lo que cambian otras pestañas. */
export function vigilarLista(alCambiar: (fichas: Ficha[]) => void, alFallar: (error: unknown) => void): () => void {
  // Si la base no abre, liveQuery se queda callado
  db.open().catch(alFallar);
  const s = liveQuery(() => db.proyectos.toArray()).subscribe({
    next: (todas) => {
      alCambiar(todas.filter((p) => p.eliminado === undefined).sort((a, b) => b.actualizado - a.actualizado));
    },
    error: alFallar,
  });
  return () => { s.unsubscribe(); };
}

/** Avisa la revisión guardada cada vez que cambia, aquí o en otra pestaña. */
export function vigilarRevision(id: string, alCambiar: (revision: number) => void): () => void {
  const s = liveQuery(() => db.proyectos.get(id)).subscribe({
    next: (ficha) => { if (ficha && ficha.eliminado === undefined) alCambiar(ficha.revision); },
    error: (error) => { console.warn(error); },
  });
  return () => { s.unsubscribe(); };
}
