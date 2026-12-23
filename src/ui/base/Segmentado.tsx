import { RadioGroup } from 'radix-ui';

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
      className={`relative grid auto-cols-fr grid-flow-col rounded-xl bg-relleno p-0.5 ${className}`}
    >
      {activa >= 0 && (
        <span
          aria-hidden
          className="absolute inset-y-0.5 left-0.5 rounded-[10px] bg-pastilla shadow-sm transition-transform duration-300 ease-suave"
          style={{
            width: `calc((100% - 4px) / ${String(opciones.length)})`,
            transform: `translateX(${String(activa * 100)}%)`,
          }}
        />
      )}
      {opciones.map((o) => (
        <RadioGroup.Item
          key={o.valor}
          value={o.valor}
          className="relative min-h-11 rounded-[10px] px-3 -outline-offset-2 data-[state=checked]:font-semibold"
        >
          {o.texto}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
