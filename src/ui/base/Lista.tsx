import { ChevronRight, type LucideIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';

interface PropsLista {
  titulo?: string;
  /** Explicación corta debajo de la tarjeta. */
  pie?: string;
  children: ReactNode;
}

/** Lista agrupada: cada hijo es una fila. */
export function Lista({ titulo, pie, children }: PropsLista) {
  const id = useId();
  return (
    <section role="group" aria-labelledby={titulo ? id : undefined}>
      {titulo && (
        <h2 id={id} className="px-4 pb-2 text-sm text-texto2">
          {titulo}
        </h2>
      )}
      <div className="lista-filas overflow-hidden rounded-xl bg-tarjeta">{children}</div>
      {pie && <p className="px-4 pt-2 text-minimo text-texto2">{pie}</p>}
    </section>
  );
}

interface PropsFila {
  etiqueta: string;
  valor?: string;
  icono?: LucideIcon;
  /** Con esto la fila completa es un botón. */
  alTocar?: () => void;
  /** Muestra › porque abre otra pantalla. */
  abre?: boolean;
  /** Control a la derecha. */
  children?: ReactNode;
}

const FILA = 'flex min-h-11 w-full items-center gap-3 px-4 text-left';

export function Fila({ etiqueta, valor, icono: Icono, alTocar, abre, children }: PropsFila) {
  const contenido = (
    <>
      {Icono && <Icono size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />}
      <span className="min-w-0 grow py-2">{etiqueta}</span>
      {valor !== undefined && <span className="min-w-0 truncate text-texto2">{valor}</span>}
      {children}
      {abre && <ChevronRight size={18} className="-mr-1 shrink-0 text-texto2" aria-hidden />}
    </>
  );
  if (!alTocar) return <div className={FILA}>{contenido}</div>;
  return (
    <button type="button" onClick={alTocar} className={`${FILA} -outline-offset-2 active:bg-relleno`}>
      {contenido}
    </button>
  );
}
