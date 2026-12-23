const formatos = new Map<number, Intl.NumberFormat>();

/** Número para mostrar, con coma decimal: 1.5 → "1,5". */
export function escribirNumero(valor: number, decimales = 2): string {
  let formato = formatos.get(decimales);
  if (!formato) {
    formato = new Intl.NumberFormat('es-CR', { maximumFractionDigits: decimales });
    formatos.set(decimales, formato);
  }
  return formato.format(valor);
}

/** Dinero para mostrar, sin decimales de más: ₡25 000 o $12,5. */
export const escribirDinero = (monto: number, moneda: 'CRC' | 'USD' = 'CRC'): string =>
  `${moneda === 'CRC' ? '₡' : '$'}${escribirNumero(monto, moneda === 'CRC' ? 0 : 2)}`;

/**
 * Lee lo que escribe la persona: acepta "1,5", "1.5" y la unidad al final ("1,5 m").
 * Con `decimales` 0, "1.500" son mil quinientos. Devuelve null si no es un número.
 */
export function leerNumero(texto: string, decimales = 2): number | null {
  let limpio = texto.replace(/\s/g, '').replace(/(m|°|%)$/i, '').replace('−', '-');
  if (decimales === 0 && /^-?\d{1,3}([.,]\d{3})+$/.test(limpio)) limpio = limpio.replace(/[.,]/g, '');
  if (!/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(limpio)) return null;
  return redondear(Number(limpio.replace(',', '.')), decimales);
}

export function redondear(valor: number, decimales = 2): number {
  const factor = 10 ** decimales;
  // `+ 0` evita el cero negativo.
  return Math.round(valor * factor) / factor + 0;
}
