import { Slider } from 'radix-ui';
import { redondear } from '../../dominio/numeros';
import { conUnidad, type PropsNumero, useCampoNumero } from './campoNumero';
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
      <Slider.Root
        value={[valor]}
        min={min}
        max={max}
        step={paso}
        data-slot="riel"
        onValueChange={([nuevo]) => { if (nuevo !== undefined) poner(redondear(nuevo)); }}
        onValueCommit={() => alTerminar?.()}
        className="relative flex h-11 touch-none items-center select-none"
      >
        <Slider.Track className="relative h-1 grow rounded-full bg-apagado">
          <Slider.Range className="absolute h-full rounded-full bg-acento" />
        </Slider.Track>
        <Slider.Thumb
          aria-label={etiqueta}
          aria-valuetext={conUnidad(valor, unidad, 2)}
          className="block size-7 rounded-full border border-linea bg-white shadow-md"
        />
      </Slider.Root>
      <MensajeCampo texto={mensaje} />
    </div>
  );
}
