import { aSuPadre, type Caja } from '../dominio/geometria';
import { chocanCajas } from '../dominio/problemas';
import type { AlmacenVivo } from '../estado/almacen';
import { ubicarEnSecciones } from '../estado/secciones';
import type { Objetos } from './objetos';

/** Guarda dónde quedó lo que se arrastró, y en qué sección. Es un solo paso de deshacer. */
export function guardarLugares(almacen: AlmacenVivo, objetos: Objetos, ids: readonly string[]) {
  const { documento, mover, cerrarGrupo } = almacen.getState();
  const movidos = ids.flatMap((id) => objetos.movil(id) ?? []).filter((m) => !m.bloqueado);
  const grupo = { grupo: 'arrastre' };
  // Los lugares se leen antes de guardar: el primer cambio vuelve a armar la escena
  mover(movidos.map(({ id, lugar }) => ({ id, ...aSuPadre(documento.objetos, id, lugar) })), grupo);
  ubicarEnSecciones(almacen, movidos.map((m) => m.id), grupo);
  cerrarGrupo();
}

const contiene = (a: Caja, b: Caja) => a.minX <= b.minX && a.maxX >= b.maxX && a.minZ <= b.minZ && a.maxZ >= b.maxZ;

/** Lo que toma un recuadro: piezas que toca y secciones completas. Dentro de una sección, solo lo de ella. */
export const enRecuadro = (objetos: Objetos, zona: Caja, dentro: string | null): string[] =>
  objetos.moviles()
    .filter((m) => !m.bloqueado && m.padre === dentro)
    .filter((m) => (m.familia === 'seccion' ? contiene(zona, m.caja) : chocanCajas(zona, m.caja)))
    .map((m) => m.id);
