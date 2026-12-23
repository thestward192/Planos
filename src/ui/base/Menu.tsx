import { Check, type LucideIcon } from 'lucide-react';
import { ContextMenu, DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';

export interface OpcionMenu {
  texto: string;
  icono?: LucideIcon;
  alElegir: () => void;
  peligro?: boolean;
  desactivada?: boolean;
  /** Para elegir una entre varias: la elegida lleva una marca. */
  elegida?: boolean;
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
  return opciones.map(({ texto, icono: Icono, alElegir, peligro, desactivada, elegida }) => (
    <Item
      key={texto}
      onSelect={alElegir}
      disabled={desactivada}
      {...(elegida !== undefined && { role: 'menuitemradio', 'aria-checked': elegida })}
      className={`flex min-h-11 items-center gap-3 px-4 outline-none select-none data-disabled:opacity-40 data-highlighted:bg-relleno ${peligro ? 'text-error' : ''}`}
    >
      <span className="grow">{texto}</span>
      {elegida && <Check size={20} strokeWidth={2} aria-hidden />}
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

interface PropsEnPunto {
  opciones: readonly OpcionMenu[];
  /** Píxeles de la ventana. */
  punto: { x: number; y: number };
  alCerrar: () => void;
}

/** Menú abierto en un punto, para lo que se dibuja en el plano y no es un elemento de la página. */
export function MenuEnPunto({ opciones, punto, alCerrar }: PropsEnPunto) {
  return (
    <DropdownMenu.Root open onOpenChange={(abierto) => { if (!abierto) alCerrar(); }}>
      <DropdownMenu.Trigger asChild>
        <span aria-hidden className="fixed size-0" style={{ left: punto.x, top: punto.y }} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={4} collisionPadding={16} className={TARJETA}>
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
