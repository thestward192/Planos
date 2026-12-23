import type { LucideIcon } from 'lucide-react';
import { ContextMenu, DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';

export interface OpcionMenu {
  texto: string;
  icono?: LucideIcon;
  alElegir: () => void;
  peligro?: boolean;
  desactivada?: boolean;
}

interface Props {
  opciones: readonly OpcionMenu[];
  /** Un solo elemento: el botón, o el área que responde al clic derecho y al toque sostenido. */
  children: ReactNode;
}

const TARJETA =
  'aparece lista-filas z-50 min-w-56 overflow-hidden rounded-xl bg-elevado text-texto shadow-flotante';

type Partes = Pick<typeof DropdownMenu, 'Item'> | Pick<typeof ContextMenu, 'Item'>;

function filas({ Item }: Partes, opciones: readonly OpcionMenu[]) {
  return opciones.map(({ texto, icono: Icono, alElegir, peligro, desactivada }) => (
    <Item
      key={texto}
      onSelect={alElegir}
      disabled={desactivada}
      className={`flex min-h-11 items-center gap-3 px-4 outline-none select-none data-disabled:opacity-40 data-highlighted:bg-relleno ${peligro ? 'text-error' : ''}`}
    >
      <span className="grow">{texto}</span>
      {Icono && <Icono size={20} strokeWidth={1.75} aria-hidden />}
    </Item>
  ));
}

/** Menú que abre un botón. */
export function Menu({ opciones, children }: Props) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={8} collisionPadding={16} className={TARJETA}>
          {filas(DropdownMenu, opciones)}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Menú con clic derecho, toque sostenido o la tecla de menú. */
export function MenuContextual({ opciones, children }: Props) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content collisionPadding={16} className={TARJETA}>
          {filas(ContextMenu, opciones)}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
