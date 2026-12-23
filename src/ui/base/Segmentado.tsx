import { RadioGroup } from 'radix-ui';
import { Pastilla, RIEL, SEGMENTO } from './Pastilla';

interface Props<T extends string> {
  /** Qué se elige, para lectores de pantalla. */
  nombre: string;
  opciones: readonly { valor: T; texto: string }[];
  valor: T;
  alCambiar: (valor: T) => void;
  className?: string;
}

/** Selector segmentado: la pastilla se desliza hasta la opción activa. Se maneja con flechas. */
export function Segmentado<T extends string>({ nombre, opciones, valor, alCambiar, className = '' }: Props<T>) {
  const activa = opciones.findIndex((o) => o.valor === valor);
  return (
    <RadioGroup.Root
      aria-label={nombre}
      value={valor}
      onValueChange={(nuevo) => {
        const opcion = opciones.find((o) => o.valor === nuevo);
        if (opcion) alCambiar(opcion.valor);
      }}
      orientation="horizontal"
      className={`${RIEL} ${className}`}
    >
      <Pastilla activa={activa} total={opciones.length} />
      {opciones.map((o) => (
        <RadioGroup.Item
          key={o.valor}
          value={o.valor}
          className={`${SEGMENTO} data-[state=checked]:font-semibold`}
        >
          {o.texto}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
