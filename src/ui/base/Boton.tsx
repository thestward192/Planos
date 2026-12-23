import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

const TIPOS = {
  /** Uno solo por pantalla. */
  principal: 'bg-acento text-sobre-acento font-semibold',
  normal: 'bg-relleno',
  texto: 'font-semibold',
  /** Sobre la tarjeta: en claro, el rojo sobre el relleno no llega al contraste AA. */
  peligro: 'bg-tarjeta text-error',
};

interface Props extends ComponentProps<'button'> {
  tipo?: keyof typeof TIPOS;
  icono?: LucideIcon;
}

export function Boton({ tipo = 'normal', icono: Icono, className = '', children, ...resto }: Props) {
  return (
    <button
      type="button"
      className={`presionable inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 disabled:opacity-40 ${TIPOS[tipo]} ${className}`}
      {...resto}
    >
      {Icono && <Icono size={20} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  );
}

interface PropsIcono extends Omit<ComponentProps<'button'>, 'children' | 'aria-label'> {
  icono: LucideIcon;
  /** Lo que hace, para lectores de pantalla y al dejar el puntero encima. */
  nombre: string;
}

/** Botón de solo icono, de 44 × 44. */
export function BotonIcono({ icono: Icono, nombre, className = '', ...resto }: PropsIcono) {
  return (
    <button
      type="button"
      aria-label={nombre}
      title={nombre}
      className={`presionable inline-grid size-11 shrink-0 place-items-center rounded-xl hover:bg-relleno aria-pressed:bg-pastilla disabled:opacity-40 aria-disabled:opacity-40 ${className}`}
      {...resto}
    >
      <Icono size={22} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
