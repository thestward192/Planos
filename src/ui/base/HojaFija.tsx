import { type KeyboardEvent, type ReactNode, useRef } from 'react';
import { textos } from '../../textos/es';
import { useArrastreVertical } from './arrastreVertical';

const ALTURAS = ['asomada', 'media', 'completa'] as const;
export type AlturaHoja = (typeof ALTURAS)[number];

/** Alto asomada, en píxeles: la agarradera y una fila. Las otras son parte del contenedor. */
const ASOMADA = 104;
const PARTE = { media: 0.5, completa: 0.92 };
export const ESTILO: Record<AlturaHoja, string> = { asomada: `${String(ASOMADA)}px`, media: '50%', completa: '92%' };

/** Píxeles que tapa la hoja. Completa casi no deja ver el plano: se encuadra como si estuviera a la mitad. */
export const tapaLaHoja = (altura: AlturaHoja, total: number) =>
  altura === 'asomada' ? ASOMADA : total * PARTE.media;

interface Props {
  titulo: string;
  altura: AlturaHoja;
  alCambiar: (altura: AlturaHoja) => void;
  /** Lo que se sigue viendo asomada, por ejemplo las pestañas. */
  cabecera: ReactNode;
  children: ReactNode;
}

/**
 * Panel de tablet vertical: siempre a la vista, con tres alturas y sin tapar el plano con un velo.
 * Va dentro de un contenedor `relative`.
 */
export function HojaFija({ titulo, altura, alCambiar, cabecera, children }: Props) {
  const hoja = useRef<HTMLElement>(null);
  const inicial = useRef(0);
  const indice = ALTURAS.indexOf(altura);

  const pasarA = (i: number) => {
    const nueva = ALTURAS[Math.min(2, Math.max(0, i))];
    if (nueva && nueva !== altura) alCambiar(nueva);
  };

  const arrastre = useArrastreVertical({
    alMover: (baja) => {
      const caja = hoja.current;
      if (!caja) return;
      if (caja.style.transition !== 'none') inicial.current = caja.offsetHeight;
      caja.style.transition = 'none';
      const total = caja.parentElement?.clientHeight ?? 0;
      const alto = Math.min(total * PARTE.completa, Math.max(ASOMADA, inicial.current - baja));
      caja.style.height = `${String(alto)}px`;
    },
    alSoltar: (baja, rapidez) => {
      const caja = hoja.current;
      if (!caja) return;
      const total = caja.parentElement?.clientHeight ?? 0;
      const alto = caja.offsetHeight;
      caja.style.transition = '';
      caja.style.height = ESTILO[altura];
      if (Math.abs(baja) < 6) {
        // Fue un toque: sube, y si ya está completa vuelve a asomarse.
        pasarA(indice === 2 ? 0 : indice + 1);
      } else if (Math.abs(rapidez) > 0.5) {
        pasarA(indice + (rapidez > 0 ? -1 : 1));
      } else {
        const distancias = [ASOMADA, total * PARTE.media, total * PARTE.completa].map((h) => Math.abs(h - alto));
        pasarA(distancias.indexOf(Math.min(...distancias)));
      }
    },
  });

  const conTeclado = (e: KeyboardEvent) => {
    const destino = { ArrowUp: indice + 1, ArrowDown: indice - 1, Home: 0, End: 2 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    pasarA(destino);
  };

  return (
    <section
      ref={hoja}
      aria-label={titulo}
      style={{ height: ESTILO[altura] }}
      className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[20px] bg-fondo shadow-flotante transition-[height] duration-300 ease-suave"
    >
      <div
        {...arrastre}
        role="slider"
        tabIndex={0}
        aria-label={textos.base.alturaHoja(titulo)}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={indice}
        aria-valuetext={textos.base.alturas[altura]}
        onKeyDown={conTeclado}
        className="grid h-11 shrink-0 cursor-grab touch-none place-items-center rounded-t-[20px] -outline-offset-2"
      >
        <span className="h-[5px] w-9 rounded-full bg-apagado" />
      </div>
      <div className="shrink-0 px-4 pb-3">{cabecera}</div>
      <div inert={altura === 'asomada'} className="grid content-start gap-6 overflow-y-auto overscroll-contain px-4 pt-1 pb-6">
        {children}
      </div>
    </section>
  );
}
