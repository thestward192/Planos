import { freeze, type Patch } from 'immer';
import { createStore } from 'zustand/vanilla';
import { nuevoId } from '../dominio/codigos';
import { esquemaCampos, esquemaObjeto } from '../dominio/esquemas';
import type { FormaCorrida } from '../dominio/forma';
import type { Documento, Punto } from '../dominio/tipos';
import * as acciones from './acciones';
import { acomodarTodas, rellenar, rellenarMovidas } from './llenado';
import { crearHistorial, type Receta } from './historial';

export interface Opciones {
  /**
   * Los cambios seguidos con el mismo grupo son un solo paso de deshacer.
   * Al soltar el deslizador hay que llamar a `cerrarGrupo`.
   */
  grupo?: string;
}

export interface Almacen {
  documento: Documento;
  puedeDeshacer: boolean;
  puedeRehacer: boolean;
  /** Reemplaza todo y vacía el historial. Lo que viene de afuera pasa antes por `migrar`. */
  abrir(documento: Documento): void;
  agregarPieza(datos: acciones.PiezaNueva, opciones?: Opciones): string;
  agregarSector(datos: acciones.SectorNuevo, opciones?: Opciones): string;
  cambiarPieza(id: string, cambios: acciones.CambiosPieza, opciones?: Opciones): void;
  cambiarSector(id: string, cambios: acciones.CambiosSector, opciones?: Opciones): void;
  /** Cambia la forma de una sección sin mover lo que tiene adentro. */
  cambiarForma(id: string, forma: FormaCorrida, opciones?: Opciones): void;
  /** Mete en una sección o saca de ella, sin mover en el terreno. */
  cambiarPadre(ids: string[], padre: string | null, opciones?: Opciones): void;
  /** Las mesas cambiadas a mano vuelven a ser del llenado automático. */
  acomodarTodas(id: string, opciones?: Opciones): void;
  cambiarDocumento(cambios: acciones.CambiosDocumento, opciones?: Opciones): void;
  mover(movimientos: acciones.Movimiento[], opciones?: Opciones): void;
  quitar(ids: string[], hijos: 'borrar' | 'soltar', opciones?: Opciones): void;
  duplicar(ids: string[], desplazamiento?: Punto, opciones?: Opciones): string[];
  reordenar(id: string, posicion: number, opciones?: Opciones): void;
  cerrarGrupo(): void;
  deshacer(): void;
  rehacer(): void;
}

/** Revisa solo lo que cambió. Un valor malo (por ejemplo NaN) lanza error y no entra al documento. */
function revisar(doc: Documento, parches: Patch[]) {
  const objetos = new Set<string>();
  const campos = new Set<keyof Documento>();
  for (const { path } of parches) {
    if (path[0] === 'objetos') objetos.add(String(path[1]));
    else campos.add(path[0] as keyof Documento);
  }
  for (const id of objetos) if (doc.objetos[id]) esquemaObjeto.parse(doc.objetos[id]);
  for (const campo of campos) esquemaCampos.shape[campo].parse(doc[campo]);
}

export type AlmacenVivo = ReturnType<typeof crearAlmacen>;

/** Sin React, para que lo usen el motor y la interfaz por igual. */
export function crearAlmacen(inicial: Documento) {
  const historial = crearHistorial();

  return createStore<Almacen>()((set, get) => {
    const publicar = (documento: Documento) => {
      set({ documento, ...historial.estado() });
    };
    const aplicar = (receta: Receta, opciones?: Opciones) => {
      publicar(historial.aplicar(get().documento, receta, revisar, opciones?.grupo));
    };

    return {
      documento: freeze(inicial, true),
      ...historial.estado(),

      abrir(documento) {
        historial.vaciar();
        publicar(freeze(documento, true));
      },
      agregarPieza(datos, opciones) {
        const id = nuevoId();
        aplicar((doc) => { acciones.agregarPieza(doc, id, datos); }, opciones);
        return id;
      },
      agregarSector(datos, opciones) {
        const id = nuevoId();
        aplicar((doc) => { acciones.agregarSector(doc, id, datos); }, opciones);
        return id;
      },
      cambiarPieza(id, cambios, opciones) {
        aplicar((doc) => { acciones.cambiarPieza(doc, id, cambios); }, opciones);
      },
      cambiarSector(id, cambios, opciones) {
        aplicar((doc) => {
          acciones.cambiarSector(doc, id, cambios);
          if ('contenido' in cambios) rellenar(doc, id);
        }, opciones);
      },
      cambiarForma(id, forma, opciones) {
        aplicar((doc) => {
          acciones.cambiarForma(doc, id, forma);
          rellenar(doc, id);
        }, opciones);
      },
      cambiarPadre(ids, padre, opciones) {
        aplicar((doc) => { acciones.cambiarPadre(doc, ids, padre); }, opciones);
      },
      acomodarTodas(id, opciones) {
        aplicar((doc) => { acomodarTodas(doc, id); }, opciones);
      },
      cambiarDocumento(cambios, opciones) {
        aplicar((doc) => { Object.assign(doc, cambios); }, opciones);
      },
      mover(movimientos, opciones) {
        aplicar((doc) => {
          acciones.mover(doc, movimientos);
          rellenarMovidas(doc, movimientos.map((m) => m.id));
        }, opciones);
      },
      quitar(ids, hijos, opciones) {
        aplicar((doc) => { acciones.quitar(doc, ids, hijos); }, opciones);
      },
      duplicar(ids, desplazamiento = { x: 1, z: 1 }, opciones) {
        let copias: string[] = [];
        aplicar((doc) => { copias = acciones.duplicar(doc, ids, desplazamiento); }, opciones);
        return copias;
      },
      reordenar(id, posicion, opciones) {
        aplicar((doc) => { acciones.reordenar(doc, id, posicion); }, opciones);
      },
      cerrarGrupo() {
        historial.cerrarGrupo(get().documento);
        set(historial.estado());
      },
      deshacer() {
        publicar(historial.deshacer(get().documento));
      },
      rehacer() {
        publicar(historial.rehacer(get().documento));
      },
    };
  });
}
