import { piezaDeMuestra } from '../catalogo/ocupados';
import type { Caja } from '../dominio/geometria';
import type { Punto } from '../dominio/tipos';
import type { SesionViva } from '../estado/sesion';
import { type Arrastre, type Ayudas, crearArrastre } from './arrastre';
import type { Objetos } from './objetos';
import type { EnPantalla, Puntero } from './puntero';

const SIN_AYUDAS: Ayudas = { guias: [], separaciones: [] };

interface Entrada {
  objetos: Objetos;
  sesion: SesionViva;
  puntero: Puntero;
  terreno: () => Caja;
  /** Si la vista permite editar en este momento. */
  activa: () => boolean;
  alMover: () => void;
}

/** Lleva piezas detrás del puntero, con imán y guías: las del documento o una que viene del catálogo. */
export function crearSeguidor({ objetos, sesion, puntero, terreno, activa, alMover }: Entrada) {
  let ayudas = SIN_AYUDAS;
  let traida: { tipo: string; arrastre: Arrastre } | null = null;

  /** Alt apaga el imán por un momento. */
  function seguir(arrastre: Arrastre, corrido: Punto, e: EnPantalla & { altKey: boolean }) {
    const r = arrastre(corrido, e.altKey ? 0 : sesion.getState().iman, puntero.metrosPorPixel(e));
    objetos.ponerLugares(r.lugares);
    ayudas = r.ayudas;
    alMover();
  }

  /** Quita de la escena la pieza que se está trayendo y dice dónde estaba. */
  function soltarTraida(): Punto | null {
    if (!traida) return null;
    const { x, z } = objetos.muestra()?.lugar ?? { x: 0, z: 0 };
    traida = null;
    ayudas = SIN_AYUDAS;
    objetos.ponerMuestra(null);
    alMover();
    return { x, z };
  }

  return {
    ayudas: () => ayudas,
    quitarAyudas: () => { ayudas = SIN_AYUDAS; },
    seguir,
    trayendo: () => traida !== null,
    /** Muestra una pieza del catálogo donde está el puntero. Devuelve si se puede soltar ahí. */
    traer(tipo: string, e: EnPantalla & { altKey: boolean }): boolean {
      const p = activa() ? puntero.enSuelo(e) : null;
      if (!p) {
        soltarTraida();
        return false;
      }
      if (traida?.tipo !== tipo) {
        const muestra = objetos.ponerMuestra(piezaDeMuestra(tipo)) && objetos.movilDeMuestra();
        if (!muestra) return false;
        traida = { tipo, arrastre: crearArrastre([muestra], objetos.moviles(), terreno()) };
      }
      seguir(traida.arrastre, p, e);
      return true;
    },
    soltarTraida,
  };
}

export type Seguidor = ReturnType<typeof crearSeguidor>;
