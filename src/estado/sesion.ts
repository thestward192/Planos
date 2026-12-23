import { createStore } from 'zustand/vanilla';
import type { AlmacenVivo } from './almacen';

/** Metros de la cuadrícula. 0 es sin imán. */
export const IMANES = [0, 0.1, 0.25, 0.5, 1] as const;
export type Iman = (typeof IMANES)[number];

/** Lo que no se guarda ni se deshace: qué está seleccionado y cómo se trabaja. */
export interface Sesion {
  /** Ids en el orden en que se eligieron. */
  seleccion: readonly string[];
  iman: Iman;
  /** Modo táctil: cada toque suma o quita, y arrastrar en un espacio vacío dibuja un recuadro. */
  varios: boolean;
  elegir(ids: readonly string[]): void;
  /** Agrega si no está; quita si ya está. */
  alternar(id: string): void;
  ponerIman(iman: Iman): void;
  ponerVarios(varios: boolean): void;
}

export function crearSesion(almacen: AlmacenVivo) {
  const sesion = createStore<Sesion>()((set, get) => ({
    seleccion: [],
    iman: 0.25,
    varios: false,
    elegir(ids) {
      const { seleccion } = get();
      if (ids.length !== seleccion.length || ids.some((id, i) => id !== seleccion[i])) set({ seleccion: ids });
    },
    alternar(id) {
      const { seleccion } = get();
      set({ seleccion: seleccion.includes(id) ? seleccion.filter((s) => s !== id) : [...seleccion, id] });
    },
    ponerIman: (iman) => { set({ iman }); },
    ponerVarios: (varios) => { set({ varios }); },
  }));
  // Lo que se borra, también al deshacer, deja de estar seleccionado
  almacen.subscribe(({ documento }) => {
    const { seleccion, elegir } = sesion.getState();
    elegir(seleccion.filter((id) => documento.objetos[id]));
  });
  return sesion;
}

export type SesionViva = ReturnType<typeof crearSesion>;
