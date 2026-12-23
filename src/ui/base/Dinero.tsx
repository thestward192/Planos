import { type PropsNumero, useCampoNumero } from './campoNumero';
import { MensajeCampo } from './MensajeCampo';

/** Monto que se escribe, sin deslizador. Vacío no: cero es sin precio. */
export function Dinero({ moneda, ...props }: Omit<PropsNumero, 'min' | 'max' | 'unidad'> & { moneda: 'CRC' | 'USD' }) {
  const unidad = moneda === 'CRC' ? '₡' : '$';
  const { campo, mensaje } = useCampoNumero({ ...props, min: 0, max: 100_000_000, unidad }, moneda === 'CRC' ? 0 : 2);
  return (
    <div className="px-4">
      <label className="flex min-h-11 items-center gap-2">
        <span className="grow py-2">{props.etiqueta}</span>
        <span aria-hidden className="text-texto2">{unidad}</span>
        <input {...campo} className="h-8 w-28 rounded-lg bg-relleno px-2 text-right" />
      </label>
      <MensajeCampo texto={mensaje} />
    </div>
  );
}
