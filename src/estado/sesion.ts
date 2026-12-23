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
  /** Esquina elegida del terreno o de la sección seleccionada, para quitarla. */
  vertice: number | null;
  /** Sección a la que se entró: adentro se eligen sus mesas y no la sección. */
  dentro: string | null;
  /** Se pidió eliminar una sección con mesas y falta decidir qué pasa con ellas. */
  porEliminar: boolean;
  /** Elegir algo que está dentro de una sección también entra a ella. */
  elegir(ids: readonly string[]): void;
  entrar(seccion: string | null): void;
  preguntarEliminar(preguntar: boolean): void;
  /** Agrega si no está; quita si ya está. */
  alternar(id: string): void;
  ponerIman(iman: Iman): void;
  ponerVarios(varios: boolean): void;
  /** Ajustar el terreno suelta las piezas; elegir una pieza termina el ajuste. */
  ponerTerreno(terreno: Sesion['terreno']): void;
  ponerVertice(vertice: number | null): void;
}

/** Sección que comparten todos, o null. */
function seccionDe(almacen: AlmacenVivo, ids: readonly string[]): string | null {
  const { objetos } = almacen.getState().documento;
  const padres = new Set(ids.map((id) => objetos[id]?.padre ?? null));
  return padres.size === 1 ? [...padres][0] ?? null : null;
}

const SIN_TERRENO = { terreno: null, vertice: null };

export function crearSesion(almacen: AlmacenVivo) {
  const sesion = createStore<Sesion>()((set, get) => ({
    seleccion: [],
    iman: 0.25,
    varios: false,
    terreno: null,
    vertice: null,
    dentro: null,
    porEliminar: false,
    elegir(ids) {
      const { seleccion } = get();
      if (ids.length !== seleccion.length || ids.some((id, i) => id !== seleccion[i])) {
        set({ seleccion: ids, vertice: null, ...(ids.length > 0 && { ...SIN_TERRENO, dentro: seccionDe(almacen, ids) }) });
      }
    },
    alternar(id) {
      const { seleccion } = get();
      get().elegir(seleccion.includes(id) ? seleccion.filter((s) => s !== id) : [...seleccion, id]);
    },
    entrar: (dentro) => { set({ dentro, seleccion: [], ...SIN_TERRENO }); },
    preguntarEliminar: (porEliminar) => { set({ porEliminar }); },
    ponerIman: (iman) => { set({ iman }); },
    ponerVarios: (varios) => { set({ varios }); },
    ponerTerreno: (terreno) => { set({ terreno, vertice: null, ...(terreno && { seleccion: [], dentro: null }) }); },
    ponerVertice: (vertice) => { set({ vertice }); },
  }));
  // Lo que se borra, también al deshacer, deja de estar seleccionado
  almacen.subscribe(({ documento }, { documento: viejo }) => {
    if (documento.terreno.contorno.length !== viejo.terreno.contorno.length) sesion.getState().ponerVertice(null);
    const { seleccion, elegir, dentro } = sesion.getState();
    if (dentro !== null && !documento.objetos[dentro]) sesion.setState({ dentro: null });
    elegir(seleccion.filter((id) => documento.objetos[id]));
    // Una mesa que se soltó en otra sección se sigue editando ahí
    const ahora = sesion.getState();
    if (ahora.seleccion.length === 0) return;
    const suya = seccionDe(almacen, ahora.seleccion);
    if (suya !== ahora.dentro) sesion.setState({ dentro: suya });
  });
  return sesion;
}

export type SesionViva = ReturnType<typeof crearSesion>;
