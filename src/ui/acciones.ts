import { Copy, Lock, LockOpen, Trash2 } from 'lucide-react';
import type { Evento } from '../estado/evento';
import { textos } from '../textos/es';
import { avisarCambio } from './avisarCambio';
import { mostrarAviso } from './base/avisoActual';
import type { OpcionMenu } from './base/Menu';

const t = textos.editar;

/** Elimina lo seleccionado y ofrece deshacerlo. Lo bloqueado se queda, y se dice por qué. */
export function eliminarSeleccion({ almacen, comandos }: Evento) {
  const [primera, ...otras] = comandos.eliminar();
  if (primera) avisarCambio(almacen, otras.length ? t.eliminadas(otras.length + 1) : t.eliminada(primera.nombre));
  else if (comandos.elegidas().length > 0) mostrarAviso(t.noSeElimina);
}

/** Menú de lo que está seleccionado en este momento. */
export function opcionesDeSeleccion(evento: Evento): OpcionMenu[] {
  const { comandos } = evento;
  const todasBloqueadas = comandos.elegidas().every((o) => o.bloqueado);
  return [
    { texto: t.duplicar, icono: Copy, alElegir: comandos.duplicar },
    {
      texto: todasBloqueadas ? t.desbloquear : t.bloquear,
      icono: todasBloqueadas ? LockOpen : Lock,
      alElegir: () => { comandos.bloquear(!todasBloqueadas); },
    },
    {
      texto: t.eliminar,
      icono: Trash2,
      peligro: true,
      desactivada: todasBloqueadas,
      alElegir: () => { eliminarSeleccion(evento); },
    },
  ];
}
