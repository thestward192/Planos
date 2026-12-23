import type { Documento, Objeto } from './tipos';

const PREFIJOS: Record<string, string> = { escenario: 'ESC', mesa: 'M', asiento: 'S' };

/** Id interno aleatorio. No usa `randomUUID` porque falta al abrir la app por http en la red local. */
export function nuevoId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** 'mesa.redonda' → 'M'. Una familia sin prefijo propio usa sus tres primeras letras. */
export function prefijoDeTipo(tipo: string): string {
  const familia = tipo.split('.')[0] ?? tipo;
  return PREFIJOS[familia] ?? familia.slice(0, 3).toUpperCase();
}

/** 1 → A, 26 → Z, 27 → AA */
export function aLetras(n: number): string {
  let texto = '';
  for (let resto = n; resto > 0; resto = Math.floor((resto - 1) / 26)) {
    texto = String.fromCharCode(65 + ((resto - 1) % 26)) + texto;
  }
  return texto;
}

export const seriePieza = (tipo: string, codigoPadre: string | null) =>
  codigoPadre === null ? `${prefijoDeTipo(tipo)}-` : `${codigoPadre}/${prefijoDeTipo(tipo)}`;

/** La serie de un código es lo que va antes de su número o letra: 'VIP-A/M5' → 'VIP-A/M', 'VIP-A' → 'VIP-'. */
export function serieDe(objeto: Objeto): string {
  if (objeto.clase === 'pieza') return objeto.codigo.replace(/\d+$/, '');
  return /^.+-[A-Z]{1,2}$/.test(objeto.codigo)
    ? objeto.codigo.replace(/[A-Z]+$/, '')
    : `${objeto.codigo}-`;
}

const codigosDe = (doc: Documento) => new Set(Object.values(doc.objetos).map((o) => o.codigo));

/**
 * Toma el siguiente código de una serie y lo anota en `consecutivos`, para que
 * un número borrado no se vuelva a usar. `usados` evita leerlos todos en cada llamada. Modifica el documento recibido.
 */
export function tomarCodigo(doc: Documento, serie: string, estilo: 'numeros' | 'letras', usados = codigosDe(doc)): string {
  let n = doc.consecutivos[serie] ?? 0;
  let codigo: string;
  do {
    n += 1;
    codigo = serie + (estilo === 'letras' ? aLetras(n) : String(n));
  } while (usados.has(codigo));
  doc.consecutivos[serie] = n;
  return codigo;
}

/** 'Mesa 3' con código …/M3 pasa a 'Mesa 7' con …/M7. Un nombre propio no se toca. */
export function nombreDeCopia(nombre: string, codigoViejo: string, codigoNuevo: string): string {
  const final = /(\d+|[A-Z]+)$/;
  const viejo = final.exec(codigoViejo)?.[0];
  const nuevo = final.exec(codigoNuevo)?.[0];
  if (!viejo || !nuevo || !nombre.endsWith(` ${viejo}`)) return nombre;
  return nombre.slice(0, -viejo.length) + nuevo;
}

const dosCifras = (n: number) => String(n).padStart(2, '0');

/** VIP-A/M5/S3 */
export const codigoSilla = (codigoMesa: string, silla: number) =>
  `${codigoMesa}/S${String(silla)}`;

/** F12/B08: clave de una butaca dentro de su sector. La fila puede ser número o letra. */
export const claveButaca = (fila: number | string, butaca: number) =>
  `F${typeof fila === 'number' ? dosCifras(fila) : fila}/B${dosCifras(butaca)}`;

/** ESTE/F12/B08 */
export const codigoButaca = (codigoSector: string, fila: number | string, butaca: number) =>
  `${codigoSector}/${claveButaca(fila, butaca)}`;
