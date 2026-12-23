import { Minus, Plus } from 'lucide-react';
import { textos } from '../../textos/es';
import { BotonIcono } from './Boton';
import { type PropsNumero, useCampoNumero } from './campoNumero';
import { MensajeCampo } from './MensajeCampo';

/** Botones − y + con el número, que también se puede escribir. Solo enteros. */
export function Cantidad(props: PropsNumero) {
  const { etiqueta, valor, min, max, paso = 1, alTerminar } = props;
  const { campo, mensaje, poner } = useCampoNumero(props, 0);
  const sumar = (cambio: number) => {
    const nuevo = Math.min(max, Math.max(min, valor + cambio));
    if (nuevo === valor) return;
    poner(nuevo);
    alTerminar?.();
  };
  // aria-disabled y no disabled: al llegar al límite, el botón no pierde el foco del teclado.
  return (
    <div className="px-4">
      <div role="group" aria-label={etiqueta} className="flex min-h-11 items-center">
        <span className="grow py-2 pr-3">{etiqueta}</span>
        <BotonIcono
          icono={Minus}
          nombre={textos.base.quitar(etiqueta)}
          aria-disabled={valor <= min}
          onClick={() => { sumar(-paso); }}
        />
        <input {...campo} className="h-8 w-16 rounded-lg bg-relleno px-1 text-center" />
        <BotonIcono
          icono={Plus}
          nombre={textos.base.agregar(etiqueta)}
          aria-disabled={valor >= max}
          onClick={() => { sumar(paso); }}
          className="-mr-3"
        />
      </div>
      <MensajeCampo texto={mensaje} />
    </div>
  );
}
