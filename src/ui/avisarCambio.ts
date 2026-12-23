import type { AlmacenVivo } from '../estado/almacen';
import { cerrarAviso, mostrarAviso } from './base/avisoActual';

/**
 * Aviso con Deshacer para el cambio que se acaba de hacer. Si después cambia algo más,
 * el aviso se va: así Deshacer nunca deshace otra cosa.
 */
export function avisarCambio(almacen: AlmacenVivo, texto: string): void {
  const id = mostrarAviso(texto, () => { almacen.getState().deshacer(); });
  const dejar = almacen.subscribe((nuevo, viejo) => {
    if (nuevo.documento === viejo.documento) return;
    dejar();
    cerrarAviso(id);
  });
}
