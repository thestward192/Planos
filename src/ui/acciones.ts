import { Copy, Lock, LockOpen, Trash2 } from 'lucide-react';
import { quitarVertice } from '../dominio/contorno';
import { SECCION } from '../dominio/forma';
import type { Punto } from '../dominio/tipos';
import type { Evento } from '../estado/evento';
import { textos } from '../textos/es';
import { avisarCambio } from './avisarCambio';
import { mostrarAviso } from './base/avisoActual';
import type { OpcionMenu } from './base/Menu';

const t = textos.editar;

/** Elimina lo seleccionado. Si hay una sección con mesas, antes pregunta qué hacer con ellas. */
export function eliminarSeleccion(evento: Evento) {
  if (evento.comandos.tieneMesas()) evento.sesion.getState().preguntarEliminar(true);
  else eliminarYAvisar(evento);
}

/** Ofrece deshacerlo. Lo bloqueado se queda, y se dice por qué. */
export function eliminarYAvisar({ almacen, comandos }: Evento, hijos?: 'borrar' | 'soltar') {
  const [primera, ...otras] = comandos.eliminar(hijos);
  if (primera) avisarCambio(almacen, otras.length ? t.eliminadas(otras.length + 1) : t.eliminada(primera.nombre));
  else if (comandos.elegidas().length > 0) mostrarAviso(t.noSeElimina);
}

/** Quita la esquina elegida, de la sección seleccionada o del terreno, si la forma lo permite. */
export function quitarEsquina({ almacen, sesion, comandos }: Evento) {
  const { vertice } = sesion.getState();
  const { documento, cambiarDocumento, cambiarForma } = almacen.getState();
  if (vertice === null) return;
  const [seccion] = comandos.elegidas();
  let puntos: Punto[] | null;
  if (seccion?.clase === 'sector') {
    puntos = seccion.contorno.t === 'libre' ? quitarVertice(seccion.contorno.puntos, vertice, SECCION.lado) : null;
    if (puntos) cambiarForma(seccion.id, { forma: { t: 'libre', puntos }, corrido: { x: 0, z: 0 } });
  } else {
    puntos = quitarVertice(documento.terreno.contorno, vertice);
    if (puntos) cambiarDocumento({ terreno: { ...documento.terreno, contorno: puntos } });
  }
  if (puntos) sesion.getState().ponerVertice(null);
  else mostrarAviso(textos.terreno.noSeQuita);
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
