import { useState } from 'react';

interface Props {
  etiqueta: string;
  valor: string;
  alCambiar: (valor: string) => void;
}

/** Fila con texto. Se aplica con Enter o al salir; Esc lo descarta. Vacío no se acepta. */
export function CampoTexto({ etiqueta, valor, alCambiar }: Props) {
  const [borrador, setBorrador] = useState<string | null>(null);
  const aplicar = () => {
    const nuevo = borrador?.trim();
    setBorrador(null);
    if (nuevo && nuevo !== valor) alCambiar(nuevo);
  };
  return (
    <label className="flex min-h-11 items-center gap-3 px-4">
      <span className="shrink-0 py-2">{etiqueta}</span>
      <input
        type="text"
        autoComplete="off"
        maxLength={80}
        value={borrador ?? valor}
        onChange={(e) => { setBorrador(e.currentTarget.value); }}
        onBlur={aplicar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') aplicar();
          if (e.key === 'Escape' && borrador !== null) {
            e.stopPropagation();
            setBorrador(null);
          }
        }}
        className="h-8 w-0 min-w-0 grow rounded-lg px-2 text-right text-texto2 focus:bg-relleno focus:text-texto"
      />
    </label>
  );
}
