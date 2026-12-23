import { ChevronDown } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { useState } from 'react';
import { tiposComo } from '../../catalogo/cambiarTipo';
import { CATALOGO } from '../../catalogo/indice';
import { textos } from '../../textos/es';
import { Miniatura } from './Miniatura';

const t = textos.editar;

interface Props {
  tipo: string;
  alCambiar: (tipo: string) => void;
  /** Explicación debajo de los tipos. */
  pie?: string;
}

/** Tipo de la pieza. Al tocarlo se ven los otros de su familia para cambiarla sin quitarla. */
export function TipoDePieza({ tipo, alCambiar, pie }: Props) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={abierto}
        onClick={() => { setAbierto(!abierto); }}
        className="flex min-h-11 w-full items-center gap-3 px-4 text-left -outline-offset-2 active:bg-relleno"
      >
        <span className="grow py-2">{t.tipo}</span>
        <span className="min-w-0 truncate text-texto2">{CATALOGO.get(tipo)?.nombre ?? tipo}</span>
        <ChevronDown size={18} aria-hidden className={`-mr-1 shrink-0 text-texto2 ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="px-4 pt-1 pb-3">
          <RadioGroup.Root aria-label={t.tipo} value={tipo} onValueChange={alCambiar} className="grid grid-cols-2 gap-2">
            {tiposComo(tipo).map((def) => (
              <RadioGroup.Item
                key={def.tipo}
                value={def.tipo}
                className="presionable grid justify-items-center gap-1 rounded-xl bg-relleno p-2 text-center text-sm data-[state=checked]:font-semibold data-[state=checked]:inset-ring-2 data-[state=checked]:inset-ring-acento"
              >
                <Miniatura def={def} grande />
                {def.nombre}
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          {pie && <p className="pt-2 text-minimo text-texto2">{pie}</p>}
        </div>
      )}
    </div>
  );
}
