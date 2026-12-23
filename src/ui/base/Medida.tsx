import { conUnidad, type PropsNumero, useCampoNumero } from './campoNumero';
import { Deslizador } from './Deslizador';
import { MensajeCampo } from './MensajeCampo';

/** Deslizador más número tocable para escribirlo. Para metros, grados y porcentajes. */
export function Medida(props: PropsNumero) {
  const { etiqueta, valor, min, max, paso = 0.05, unidad = 'm', alTerminar } = props;
  const { campo, mensaje, poner } = useCampoNumero({ ...props, unidad }, 2);
  return (
    <div className="px-4">
      <div className="flex min-h-11 items-center gap-3">
        <span className="grow py-2">{etiqueta}</span>
        <label className="flex min-h-11 items-center gap-1 text-texto2">
          <input
            {...campo}
            className="h-8 w-20 rounded-lg bg-relleno px-2 text-right text-texto"
          />
          <span aria-hidden className="w-4">{unidad}</span>
        </label>
      </div>
      <Deslizador
        etiqueta={etiqueta}
        valor={valor}
        min={min}
        max={max}
        paso={paso}
        texto={conUnidad(valor, unidad, 2)}
        alCambiar={poner}
        alTerminar={alTerminar}
      />
      <MensajeCampo texto={mensaje} />
    </div>
  );
}
