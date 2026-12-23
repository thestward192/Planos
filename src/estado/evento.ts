import type { Documento } from '../dominio/tipos';
import { crearAlmacen } from './almacen';
import { crearComandos } from './comandos';
import { crearSesion } from './sesion';

/** Un evento abierto: sus datos, lo que está seleccionado y lo que se puede hacer con eso. */
export function abrirEvento(documento: Documento) {
  const almacen = crearAlmacen(documento);
  const sesion = crearSesion(almacen);
  return { almacen, sesion, comandos: crearComandos(almacen, sesion) };
}

export type Evento = ReturnType<typeof abrirEvento>;
