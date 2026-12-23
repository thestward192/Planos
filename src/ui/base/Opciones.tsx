import { RadioGroup } from 'radix-ui';

export interface Opcion {
  valor: string;
  texto: string;
  /** Uno o dos colores de muestra. */
  colores?: readonly string[] | undefined;
}

interface Props {
  etiqueta: string;
  opciones: readonly Opcion[];
  valor: string;
  alCambiar: (valor: string) => void;
}

/** Fila para elegir una opción entre varias, con su color a la vista. */
export function Opciones({ etiqueta, opciones, valor, alCambiar }: Props) {
  return (
    <div className="px-4 pt-2 pb-3">
      <p className="pb-2">{etiqueta}</p>
      <RadioGroup.Root aria-label={etiqueta} value={valor} onValueChange={alCambiar} className="grid grid-cols-2 gap-2">
        {opciones.map((o) => (
          <RadioGroup.Item
            key={o.valor}
            value={o.valor}
            className="presionable flex min-h-11 items-center gap-2 rounded-xl bg-relleno px-3 text-left data-[state=checked]:font-semibold data-[state=checked]:inset-ring-2 data-[state=checked]:inset-ring-acento"
          >
            {o.colores && (
              <span aria-hidden className="flex size-5 shrink-0 overflow-hidden rounded-full border border-linea">
                {o.colores.map((color) => (
                  <span key={color} className="grow" style={{ background: color }} />
                ))}
              </span>
            )}
            {o.texto}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}
