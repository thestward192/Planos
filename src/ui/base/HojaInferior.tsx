import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { type ReactNode, useRef } from 'react';
import { textos } from '../../textos/es';
import { useArrastreVertical } from './arrastreVertical';
import { BotonIcono } from './Boton';

interface Props {
  titulo: string;
  abierta: boolean;
  alCerrar: () => void;
  children: ReactNode;
}

/** Hoja que sale desde abajo sobre lo demás. Se cierra al arrastrarla, con Esc o tocando afuera. */
export function HojaInferior({ titulo, abierta, alCerrar, children }: Props) {
  const hoja = useRef<HTMLDivElement>(null);
  const abridor = useRef<Element | null>(null);
  const arrastre = useArrastreVertical({
    alMover: (baja) => {
      if (!hoja.current) return;
      hoja.current.style.transition = 'none';
      hoja.current.style.transform = `translateY(${String(Math.max(0, baja))}px)`;
    },
    alSoltar: (baja, rapidez) => {
      if (!hoja.current) return;
      if (rapidez > 0.5 || baja > hoja.current.offsetHeight / 3) {
        alCerrar();
      } else {
        hoja.current.style.transition = '';
        hoja.current.style.transform = '';
      }
    },
  });

  return (
    <Dialog.Root open={abierta} onOpenChange={(abrir) => { if (!abrir) alCerrar(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="aparece fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          ref={hoja}
          aria-describedby={undefined}
          onOpenAutoFocus={() => { abridor.current = document.activeElement; }}
          onCloseAutoFocus={(e) => {
            // Radix solo devuelve el foco a su propio botón; aquí la hoja la abre cualquiera.
            e.preventDefault();
            if (abridor.current instanceof HTMLElement) abridor.current.focus();
          }}
          className="sube fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[92dvh] max-w-2xl flex-col rounded-t-[20px] bg-fondo shadow-flotante transition-transform duration-300 ease-suave"
        >
          <div {...arrastre} className="shrink-0 cursor-grab touch-none pt-2 select-none">
            <span aria-hidden className="mx-auto block h-[5px] w-9 rounded-full bg-apagado" />
            <div className="flex items-center gap-3 pr-2 pb-2 pl-4">
              <Dialog.Title className="grow text-titulo font-bold">{titulo}</Dialog.Title>
              <Dialog.Close asChild>
                <BotonIcono icono={X} nombre={textos.base.cerrar} onPointerDown={(e) => { e.stopPropagation(); }} />
              </Dialog.Close>
            </div>
          </div>
          <div className="grid gap-6 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(24px,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
