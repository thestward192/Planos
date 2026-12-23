import type { AlmacenVivo } from '../estado/almacen';
import { type DatoMedido, escribirMedida, type MedidaEditable } from '../estado/medidas';
import { textoDeCampo } from '../textos/campos';
import { textos } from '../textos/es';
import { mostrarAviso } from './base/avisoActual';
import { useCampoNumero } from './base/campoNumero';

const t = textos.plano;

/** Medida tocada en el plano y el centro de su etiqueta, en píxeles de la ventana. */
export interface MedidaTocada {
  medida: MedidaEditable;
  x: number;
  y: number;
}

function nombreDe(dato: DatoMedido): string {
  if (dato.t === 'lado' || dato.t === 'ladoDeSeccion') return t.largoDelLado;
  if (dato.t === 'distancia') return t.distanciaAlEscenario;
  if (dato.t === 'terreno') return t.medidaDelTerreno(textoDeCampo('medidas', dato.clave));
  return textoDeCampo('medidas', dato.clave);
}

interface Props extends MedidaTocada {
  almacen: AlmacenVivo;
  alCerrar: () => void;
}

/** Campo que se abre encima de la medida. Se aplica con Enter o al salir; Esc lo descarta. */
export function MedidaEnPlano({ almacen, medida, x, y, alCerrar }: Props) {
  const { dato, valor, min, max } = medida;
  const { campo } = useCampoNumero({
    etiqueta: nombreDe(dato),
    valor,
    min,
    max,
    unidad: 'm',
    alCambiar: (nuevo) => { if (!escribirMedida(almacen, dato, nuevo)) mostrarAviso(t.seCruza); },
    alLimitar: mostrarAviso,
  }, 2);
  return (
    <label
      className="fixed z-40 flex h-11 -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-xl bg-elevado px-2 text-texto2 shadow-flotante"
      style={{ left: `clamp(70px, ${String(x)}px, calc(100vw - 70px))`, top: y }}
    >
      <input
        {...campo}
        ref={(input) => { input?.focus(); }}
        onBlur={(e) => {
          campo.onBlur?.(e);
          alCerrar();
        }}
        onKeyDown={(e) => {
          campo.onKeyDown?.(e);
          if (e.key === 'Enter' || e.key === 'Escape') alCerrar();
        }}
        className="h-8 w-20 rounded-lg bg-relleno px-2 text-right text-texto"
      />
      <span aria-hidden>m</span>
    </label>
  );
}
