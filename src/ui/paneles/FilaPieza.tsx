import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { DefPieza } from '../../catalogo/contrato';
import { escribirNumero } from '../../dominio/numeros';
import { Miniatura } from './Miniatura';

/** Lo que hace el plano mientras se trae una pieza. */
export interface Destino {
  /** Devuelve si la pieza ya se ve en el plano y se puede soltar ahí. */
  mover: (def: DefPieza, e: { clientX: number; clientY: number; altKey: boolean }) => boolean;
  soltar: (def: DefPieza) => void;
  cancelar: () => void;
}

const TEMBLOR = 6;
/** Con el dedo hay que sostener un momento: si no, arrastrar es desplazar la lista. */
const ESPERA_DEDO = 300;

interface Viaje {
  id: number;
  x: number;
  y: number;
  activo: boolean;
  encima: boolean;
}

/** Medida base: diámetro, o ancho × fondo. */
function medidaBase({ medidas }: DefPieza): string {
  const { diametro, ancho, fondo } = medidas;
  const valores = diametro ? [diametro] : [ancho, fondo].filter((m) => m !== undefined);
  return valores.length ? `${valores.map((m) => escribirNumero(m.base)).join(' × ')} m` : '';
}

interface Props {
  def: DefPieza;
  /** Tocarla la pone en el primer espacio libre. */
  alAgregar: (def: DefPieza) => void;
  destino: Destino;
}

/** Pieza del catálogo: se toca o se arrastra al plano, con mouse, lápiz o dedo. */
export function FilaPieza({ def, alAgregar, destino }: Props) {
  const viaje = useRef<Viaje | null>(null);
  const espera = useRef(0);
  /** El navegador manda un clic al soltar: ese no agrega otra pieza. */
  const recien = useRef(false);
  const boton = useRef<HTMLButtonElement>(null);
  const [fantasma, setFantasma] = useState<{ x: number; y: number } | null>(null);
  const { mover, soltar, cancelar } = destino;

  useEffect(() => {
    const zona = boton.current;
    // Ya agarrada, el dedo mueve la pieza y no la lista. React no permite evitarlo desde onTouchMove.
    const quieta = (e: TouchEvent) => { if (viaje.current?.activo) e.preventDefault(); };
    zona?.addEventListener('touchmove', quieta, { passive: false });
    return () => {
      window.clearTimeout(espera.current);
      zona?.removeEventListener('touchmove', quieta);
    };
  }, []);

  function terminar() {
    window.clearTimeout(espera.current);
    viaje.current = null;
    setFantasma(null);
  }

  useEffect(() => {
    if (!fantasma) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      terminar();
      cancelar();
    };
    window.addEventListener('keydown', alTeclear, true);
    return () => { window.removeEventListener('keydown', alTeclear, true); };
  }, [fantasma, cancelar]);

  function llevar(v: Viaje, e: { clientX: number; clientY: number; altKey: boolean }) {
    const sobrePlano = document.elementFromPoint(e.clientX, e.clientY)?.matches('.lienzo') ?? false;
    const encima = sobrePlano && mover(def, e);
    if (v.encima && !encima) cancelar();
    v.encima = encima;
    // Sobre el plano ya se ve la pieza real
    setFantasma(encima ? { x: -99, y: -99 } : { x: e.clientX, y: e.clientY });
  }

  const eventos = {
    onPointerDown: (e: PointerEvent) => {
      if (viaje.current || e.button !== 0) return;
      recien.current = false;
      const v: Viaje = { id: e.pointerId, x: e.clientX, y: e.clientY, activo: false, encima: false };
      viaje.current = v;
      if (e.pointerType === 'mouse') return;
      espera.current = window.setTimeout(() => {
        // Un cuadro después: si el equipo se trabó, primero llega lo que el dedo ya se movió
        requestAnimationFrame(() => {
          if (viaje.current !== v) return;
          v.activo = true;
          llevar(v, { clientX: v.x, clientY: v.y, altKey: false });
        });
      }, ESPERA_DEDO);
    },
    onPointerMove: (e: PointerEvent) => {
      const v = viaje.current;
      if (v?.id !== e.pointerId) return;
      if (!v.activo) {
        if (Math.hypot(e.clientX - v.x, e.clientY - v.y) < TEMBLOR) return;
        if (e.pointerType !== 'mouse') {
          terminar();
          return;
        }
        v.activo = true;
      }
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
      llevar(v, e);
    },
    onPointerUp: (e: PointerEvent) => {
      const v = viaje.current;
      if (v?.id !== e.pointerId) return;
      recien.current = v.activo;
      terminar();
      if (v.encima) soltar(def);
    },
    onPointerCancel: () => {
      if (!viaje.current) return;
      terminar();
      cancelar();
    },
    onContextMenu: (e: { preventDefault: () => void }) => { if (viaje.current) e.preventDefault(); },
  };

  return (
    <button
      ref={boton}
      type="button"
      onClick={() => {
        if (!recien.current) alAgregar(def);
        recien.current = false;
      }}
      {...eventos}
      className="flex w-full items-center gap-3 px-4 py-2 text-left select-none -outline-offset-2 active:bg-relleno"
    >
      <Miniatura def={def} />
      <span className="min-w-0 grow">
        <span className="block">{def.nombre}</span>
        <span className="block text-sm text-texto2">{medidaBase(def)}</span>
      </span>
      {fantasma && createPortal(
        <span
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-50 rounded-lg bg-elevado shadow-flotante"
          style={{ transform: `translate(${String(fantasma.x - 24)}px, ${String(fantasma.y - 24)}px)` }}
        >
          <Miniatura def={def} />
        </span>,
        document.body,
      )}
    </button>
  );
}
