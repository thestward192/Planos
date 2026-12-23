import { beforeEach, expect, test } from 'vitest';
import { crearComandos } from './comandos';
import { almacenDeEjemplo } from './ejemplo';
import { crearSesion } from './sesion';

let almacen = almacenDeEjemplo();
let sesion = crearSesion(almacen);
let comandos = crearComandos(almacen, sesion);
const doc = () => almacen.getState().documento;
const pasos = () => {
  let n = 0;
  while (almacen.getState().puedeDeshacer) { almacen.getState().deshacer(); n += 1; }
  return n;
};

beforeEach(() => {
  almacen = almacenDeEjemplo();
  sesion = crearSesion(almacen);
  comandos = crearComandos(almacen, sesion);
  sesion.getState().elegir(doc().orden.slice(1));
});

test('mover, girar, alinear y distribuir son un paso cada uno', () => {
  comandos.mover(1, 0.25);
  comandos.girar(15);
  comandos.alinear('arriba');
  comandos.distribuir('x');
  expect(comandos.elegidas().map((o) => [o.x, o.z, o.giro])).toEqual([[3.5, 4.75, 15], [-0.5, 4.75, 15], [-4.5, 4.75, 15]]);
  // Ya estaban alineadas y repartidas: eso no gasta pasos
  expect(pasos()).toBe(2);
});

test('lo bloqueado no se mueve ni se borra, y bloquear varias es un paso', () => {
  comandos.bloquear(true);
  comandos.mover(1, 1);
  expect(comandos.eliminar()).toEqual([]);
  expect(doc().orden).toHaveLength(4);
  expect(pasos()).toBe(1);
});

test('duplicar no encima y deja elegidas las copias; al deshacer se sueltan', () => {
  const antes = sesion.getState().seleccion;
  comandos.duplicar();
  const { seleccion } = sesion.getState();
  expect(seleccion).toHaveLength(3);
  expect(seleccion.some((id) => antes.includes(id))).toBe(false);
  almacen.getState().deshacer();
  expect(sesion.getState().seleccion).toEqual([]);
});
