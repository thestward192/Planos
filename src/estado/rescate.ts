import { leerDocumento } from '../dominio/migrar';
import type { Documento } from '../dominio/tipos';

/**
 * Copia de emergencia. Al cerrar la página no da tiempo de esperar a la base de datos,
 * y esto se escribe al instante. Al abrir el proyecto se recupera.
 */
const clave = (id: string) => `rescate:${id}`;

export function ponerRescate(documento: Documento, revision: number): boolean {
  try {
    localStorage.setItem(clave(documento.id), JSON.stringify({ revision, documento: JSON.stringify(documento) }));
    return true;
  } catch {
    return false; // Guardado bloqueado, o el documento no cabe
  }
}

export function leerRescate(id: string): { revision: number; documento: Documento } | null {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(clave(id)) ?? 'null');
    if (typeof datos !== 'object' || datos === null || !('revision' in datos) || !('documento' in datos)) return null;
    const leido = leerDocumento(String(datos.documento));
    return leido.ok ? { revision: Number(datos.revision), documento: leido.documento } : null;
  } catch {
    return null;
  }
}

export function borrarRescate(id: string): void {
  try {
    localStorage.removeItem(clave(id));
  } catch {
    // Sin guardado tampoco hay nada que borrar
  }
}
