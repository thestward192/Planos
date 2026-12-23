import type { MedidaEditable } from '../estado/medidas';
import type { SesionViva } from '../estado/sesion';
import type { Agarre } from './agarres';
import type { Camaras } from './camaras';
import type { Capa } from './capa';
import type { Objetos } from './objetos';
import type { Puntero } from './puntero';

/** Píxeles a los que se agarra un punto de control. */
const AGARRE = { mouse: 10, dedo: 22, preciso: 14 };
const MARGEN_DEDO = 12;
const MARGEN_MEDIDA = 8;

export const esMouse = (e: PointerEvent) => e.pointerType === 'mouse';

interface Entrada {
  puntero: Puntero;
  capa: Capa;
  camaras: Camaras;
  objetos: Objetos;
  sesion: SesionViva;
}

/** Qué hay debajo del puntero: un punto de control, una medida o una pieza. */
export function crearApuntado({ puntero, capa, camaras, objetos, sesion }: Entrada) {
  const enPlano = () => camaras.vista() === 'plano';

  /** Con el dedo alcanza más, pero dentro de una pieza gana moverla. */
  function agarre(e: PointerEvent): Agarre | undefined {
    if (!enPlano()) return undefined;
    const c = capa.controlEn(e, esMouse(e) ? AGARRE.mouse : AGARRE.dedo);
    if (!c || (c.lejos > AGARRE.preciso && puntero.piezaEnPlano(e, objetos.lista()))) return undefined;
    return c.agarre;
  }

  function medida(e: PointerEvent): { medida: MedidaEditable; x: number; y: number } | null {
    return enPlano() ? capa.medidaEn(e, esMouse(e) ? 0 : MARGEN_MEDIDA) : null;
  }

  /** Lo que se ve bajo el puntero, sin pensar en secciones. */
  function piezaVista(e: PointerEvent): { id: string; altura: number } | null {
    if (!enPlano()) {
      const r = puntero.piezaEn3D(e, objetos.lista());
      return r && { id: r.montado.pieza.id, altura: r.altura };
    }
    const margen = esMouse(e) ? 0 : MARGEN_DEDO * puntero.metrosPorPixel(e);
    const m = puntero.piezaEnPlano(e, objetos.lista(), margen);
    return m && { id: m.pieza.id, altura: 0 };
  }

  const seccionEn = (e: PointerEvent) => {
    const p = puntero.enSuelo(e);
    return (p && objetos.seccionEn(p)?.sector.id) ?? null;
  };

  /**
   * Qué se elige al tocar. Una mesa de una sección elige la sección, salvo que ya se haya entrado a ella;
   * adentro, el piso de la sección cuenta como espacio vacío.
   */
  function pieza(e: PointerEvent): { id: string; altura: number } | null {
    const { dentro } = sesion.getState();
    const vista = piezaVista(e);
    if (vista) {
      const padre = objetos.movil(vista.id)?.padre ?? null;
      return padre === null || padre === dentro ? vista : { ...vista, id: padre };
    }
    const id = seccionEn(e);
    return id === null || id === dentro ? null : { id, altura: 0 };
  }

  return {
    agarre,
    medida,
    pieza,
    seccionEn,
    cursor(e: PointerEvent): string {
      if (!enPlano()) return '';
      if (agarre(e)) return 'crosshair';
      if (medida(e)) return 'pointer';
      const m = objetos.movil(pieza(e)?.id ?? '');
      if (!m) return '';
      return m.bloqueado || sesion.getState().varios ? 'pointer' : 'move';
    },
  };
}

export type Apuntado = ReturnType<typeof crearApuntado>;
