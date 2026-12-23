import { type PointerEvent, useRef } from 'react';

interface Opciones {
  /** Cuánto bajó el dedo desde que empezó, en píxeles (negativo si subió). */
  alMover: (baja: number) => void;
  /** `rapidez` en píxeles por milisegundo, positiva hacia abajo. */
  alSoltar: (baja: number, rapidez: number) => void;
}

/** Arrastre de la agarradera de una hoja, con dedo, lápiz o mouse. */
export function useArrastreVertical({ alMover, alSoltar }: Opciones) {
  const toque = useRef<{ id: number; inicio: number; y: number; t: number; rapidez: number } | null>(null);

  const soltar = (e: PointerEvent) => {
    const actual = toque.current;
    if (actual?.id !== e.pointerId) return;
    toque.current = null;
    // Si el dedo se detuvo antes de soltar, ya no lleva impulso.
    const rapidez = e.timeStamp - actual.t > 80 ? 0 : actual.rapidez;
    alSoltar(actual.y - actual.inicio, rapidez);
  };

  return {
    onPointerDown: (e: PointerEvent) => {
      if (toque.current || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      toque.current = { id: e.pointerId, inicio: e.clientY, y: e.clientY, t: e.timeStamp, rapidez: 0 };
    },
    onPointerMove: (e: PointerEvent) => {
      const actual = toque.current;
      if (actual?.id !== e.pointerId) return;
      const tiempo = e.timeStamp - actual.t;
      if (tiempo > 0) actual.rapidez = (e.clientY - actual.y) / tiempo;
      actual.y = e.clientY;
      actual.t = e.timeStamp;
      alMover(e.clientY - actual.inicio);
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
  };
}
