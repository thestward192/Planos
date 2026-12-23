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
  /** Ajuste del terreno en el plano: apagado, estirando el rectángulo o moviendo esquinas. */
  terreno: null | 'estirar' | 'esquinas';
  /** Esquina del terreno elegida, para quitarla. */
  vertice: number | null;
  elegir(ids: readonly string[]): void;
  /** Agrega si no está; quita si ya está. */
  alternar(id: string): void;
  ponerIman(iman: Iman): void;
  ponerVarios(varios: boolean): void;
  /** Ajustar el terreno suelta las piezas; elegir una pieza termina el ajuste. */
  ponerTerreno(terreno: Sesion['terreno']): void;
  ponerVertice(vertice: number | null): void;
}

const SIN_TERRENO = { terreno: null, vertice: null };

export function crearSesion(almacen: AlmacenVivo) {
  const sesion = createStore<Sesion>()((set, get) => ({
    seleccion: [],
    iman: 0.25,
    varios: false,
    terreno: null,
    vertice: null,
    elegir(ids) {
      const { seleccion } = get();
      if (ids.length !== seleccion.length || ids.some((id, i) => id !== seleccion[i])) {
        set({ seleccion: ids, ...(ids.length > 0 && SIN_TERRENO) });
      }
    },
    alternar(id) {
      const { seleccion } = get();
      set({ seleccion: seleccion.includes(id) ? seleccion.filter((s) => s !== id) : [...seleccion, id], ...SIN_TERRENO });
    },
    ponerIman: (iman) => { set({ iman }); },
    ponerVarios: (varios) => { set({ varios }); },
    ponerTerreno: (terreno) => { set({ terreno, vertice: null, ...(terreno && { seleccion: [] }) }); },
    ponerVertice: (vertice) => { set({ vertice }); },
  }));
  // Lo que se borra, también al deshacer, deja de estar seleccionado
  almacen.subscribe(({ documento }, { documento: viejo }) => {
    if (documento.terreno.contorno.length !== viejo.terreno.contorno.length) sesion.getState().ponerVertice(null);
    const { seleccion, elegir } = sesion.getState();
    elegir(seleccion.filter((id) => documento.objetos[id]));
  });
  return sesion;
}

export type SesionViva = ReturnType<typeof crearSesion>;
