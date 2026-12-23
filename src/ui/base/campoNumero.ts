import { type ComponentProps, useState } from 'react';
import { escribirNumero, leerNumero } from '../../dominio/numeros';
import { textos } from '../../textos/es';

export interface PropsNumero {
  etiqueta: string;
  valor: number;
  min: number;
  max: number;
  /** Cuánto cambia con cada flecha, tramo del deslizador o toque de − y +. */
  paso?: number;
  unidad?: string;
  alCambiar: (valor: number) => void;
  /** Al soltar o confirmar: aquí se llama a `cerrarGrupo()` del almacén. */
  alTerminar?: () => void;
  /** Se escribió algo que no se pudo usar tal cual. Para campos que se cierran al aplicar. */
  alLimitar?: (mensaje: string) => void;
}

export function conUnidad(valor: number, unidad: string, decimales: number): string {
  const separador = unidad && unidad !== '°' ? ' ' : '';
  return `${escribirNumero(valor, decimales)}${separador}${unidad}`;
}

/**
 * Número que se toca para escribirlo. Mientras se escribe hay un borrador; se aplica con Enter
 * o al salir y se descarta con Esc. Si se pasa del límite, queda en el límite y lo dice.
 */
export function useCampoNumero(props: PropsNumero, decimales: number) {
  const { etiqueta, valor, min, max, unidad = '', alCambiar, alTerminar, alLimitar } = props;
  const [borrador, setBorrador] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState('');
  const avisar = (texto: string) => {
    setMensaje(texto);
    alLimitar?.(texto);
  };

  const aplicar = () => {
    if (borrador === null) return;
    setBorrador(null);
    const leido = leerNumero(borrador, decimales);
    if (leido === null) {
      avisar(decimales === 0 ? textos.base.noEsEntero : textos.base.noEsNumero);
      return;
    }
    if (leido < min) avisar(textos.base.minimo(conUnidad(min, unidad, decimales)));
    else if (leido > max) avisar(textos.base.maximo(conUnidad(max, unidad, decimales)));
    const nuevo = Math.min(max, Math.max(min, leido));
    if (nuevo !== valor) {
      alCambiar(nuevo);
      alTerminar?.();
    }
  };

  const campo: ComponentProps<'input'> = {
    type: 'text',
    // El teclado decimal del iPhone no trae el signo menos.
    inputMode: min < 0 ? 'text' : decimales === 0 ? 'numeric' : 'decimal',
    autoComplete: 'off',
    'aria-label': unidad ? `${etiqueta} (${unidad})` : etiqueta,
    value: borrador ?? escribirNumero(valor, decimales),
    onFocus: (e) => { e.currentTarget.select(); },
    onChange: (e) => {
      setMensaje('');
      setBorrador(e.currentTarget.value);
    },
    onBlur: aplicar,
    onKeyDown: (e) => {
      if (e.key === 'Enter') aplicar();
      if (e.key === 'Escape' && borrador !== null) {
        // Solo descarta lo escrito; no cierra la hoja ni suelta la selección.
        e.preventDefault();
        e.stopPropagation();
        setBorrador(null);
      }
    },
  };

  /** Cambio desde el deslizador o los botones. */
  const poner = (nuevo: number) => {
    setMensaje('');
    setBorrador(null);
    alCambiar(nuevo);
  };

  return { campo, mensaje, poner };
}
