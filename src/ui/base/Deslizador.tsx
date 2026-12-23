import { Slider } from 'radix-ui';
import { redondear } from '../../dominio/numeros';

interface Props {
  etiqueta: string;
  valor: number;
  min: number;
  max: number;
  paso: number;
  /** Cómo se lee el valor, con su unidad. */
  texto: string;
  alCambiar: (valor: number) => void;
  alTerminar?: () => void;
}

/** Riel y perilla. Suelto solo se usa junto a un campo donde también se pueda escribir el valor. */
export function Deslizador({ etiqueta, valor, min, max, paso, texto, alCambiar, alTerminar }: Props) {
  return (
    <Slider.Root
      value={[valor]}
      min={min}
      max={max}
      step={paso}
      data-slot="riel"
      onValueChange={([nuevo]) => { if (nuevo !== undefined) alCambiar(redondear(nuevo)); }}
      onValueCommit={() => alTerminar?.()}
      // Radix no confirma si se arrastra y se vuelve al mismo valor; el grupo igual se cierra.
      onPointerUp={() => alTerminar?.()}
      onPointerCancel={() => alTerminar?.()}
      className="relative flex h-11 touch-none items-center select-none"
    >
      <Slider.Track className="relative h-1 grow rounded-full bg-apagado">
        <Slider.Range className="absolute h-full rounded-full bg-acento" />
      </Slider.Track>
      <Slider.Thumb
        aria-label={etiqueta}
        aria-valuetext={texto}
        className="block size-7 rounded-full border border-linea bg-white shadow-md"
      />
    </Slider.Root>
  );
}
