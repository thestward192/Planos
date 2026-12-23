import { ZodError } from 'zod';
import { esquemaDocumento } from './esquemas';
import { migrarV1 } from './prototipo';
import type { Documento } from './tipos';

export type ResultadoAbrir =
  | { ok: true; documento: Documento }
  /** `detalles` es técnico; el mensaje para la persona lo pone la interfaz según `motivo`. */
  | { ok: false; motivo: 'no-es-json' | 'version-desconocida' | 'datos-invalidos'; detalles: string[] };

const VERSION_ACTUAL = 2;

/** Un paso por versión: MIGRACIONES[n] convierte de la versión n a la n + 1. */
const MIGRACIONES: Record<number, (datos: unknown) => unknown> = { 1: migrarV1 };

const versionDe = (datos: unknown): unknown =>
  typeof datos === 'object' && datos !== null && 'version' in datos ? datos.version : undefined;

/** Convierte datos de cualquier versión conocida y los valida. Nunca lanza por datos malos. */
export function migrar(datos: unknown): ResultadoAbrir {
  const version = versionDe(datos);
  if (
    typeof version !== 'number' ||
    (version !== VERSION_ACTUAL && !Object.hasOwn(MIGRACIONES, version))
  ) {
    return { ok: false, motivo: 'version-desconocida', detalles: [String(version)] };
  }
  try {
    let actual = datos;
    for (let v = version; v < VERSION_ACTUAL; v++) actual = MIGRACIONES[v]?.(actual);
    return { ok: true, documento: esquemaDocumento.parse(actual) };
  } catch (error) {
    if (!(error instanceof ZodError)) throw error;
    const detalles = error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    return { ok: false, motivo: 'datos-invalidos', detalles };
  }
}

/** Para archivos: del texto al documento validado. */
export function leerDocumento(texto: string): ResultadoAbrir {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: 'no-es-json', detalles: [] };
  }
  return migrar(datos);
}
