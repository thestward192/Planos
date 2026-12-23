import { Switch } from 'radix-ui';
import { useId } from 'react';

interface Props {
  etiqueta: string;
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  desactivado?: boolean;
}

/** Fila con interruptor de 51 × 31. Toda la fila lo cambia. */
export function Interruptor({ etiqueta, activo, alCambiar, desactivado }: Props) {
  const id = useId();
  return (
    <label htmlFor={id} className={`flex min-h-11 items-center gap-3 px-4 ${desactivado ? 'opacity-40' : ''}`}>
      <span className="grow py-2">{etiqueta}</span>
      <Switch.Root
        id={id}
        checked={activo}
        onCheckedChange={alCambiar}
        disabled={desactivado}
        className="h-[31px] w-[51px] shrink-0 rounded-full bg-apagado p-0.5 transition-colors duration-250 ease-suave data-[state=checked]:bg-acento"
      >
        <Switch.Thumb className="block size-[27px] rounded-full bg-white shadow-sm transition-[translate,background-color] duration-250 ease-suave data-[state=checked]:translate-x-5 data-[state=checked]:bg-sobre-acento" />
      </Switch.Root>
    </label>
  );
}
