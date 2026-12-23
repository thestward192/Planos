import { crearComandos } from './comandos';
import { almacenDeEjemplo } from './ejemplo';
import { crearSesion } from './sesion';

/** Un evento abierto: sus datos, lo que está seleccionado y lo que se puede hacer con eso. */
export function abrirEvento() {
  const almacen = almacenDeEjemplo();
  const sesion = crearSesion(almacen);
  return { almacen, sesion, comandos: crearComandos(almacen, sesion) };
}

export type Evento = ReturnType<typeof abrirEvento>;
