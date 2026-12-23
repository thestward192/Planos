import { beforeEach, expect, test } from 'vitest';
import { lugarEnTerreno } from '../dominio/geometria';
import { crearComandos } from './comandos';
import { almacenDeEjemplo } from './ejemplo';
import { agregarSeccion, sueltasEncima, ubicarEnSecciones } from './secciones';
import { crearSesion } from './sesion';

let almacen = almacenDeEjemplo();
let sesion = crearSesion(almacen);
const s = () => almacen.getState();
const doc = () => s().documento;
const lugares = (ids: string[]) => ids.map((id) => lugarEnTerreno(doc().objetos, id));
const parecidos = (a: ReturnType<typeof lugares>, b: ReturnType<typeof lugares>) => {
  a.forEach((p, i) => {
    expect(p.x).toBeCloseTo(b[i]?.x ?? NaN, 2);
    expect(p.z).toBeCloseTo(b[i]?.z ?? NaN, 2);
    expect(p.giro).toBeCloseTo(b[i]?.giro ?? NaN, 2);
  });
};

beforeEach(() => {
  almacen = almacenDeEjemplo();
  sesion = crearSesion(almacen);
});

test('crear una sección es un paso, con código y letra', () => {
  const { id, cabe } = agregarSeccion(almacen, 'pie', 'De pie');
  expect(cabe).toBe(true);
  expect(doc().objetos[id]).toMatchObject({ codigo: 'PIE-A', nombre: 'De pie A', contenido: { t: 'pie' }, borde: { tipo: 'cinta' } });
  s().deshacer();
  expect(s().puedeDeshacer).toBe(false);
});

test('girar una sección con 10 mesas lleva todo; meter y sacar conserva el lugar', () => {
  const mesa = doc().orden[1] ?? '';
  const mesas = [mesa, ...Array.from({ length: 9 }, () => s().duplicar([mesa], { x: 0.3, z: 0.1 })[0] ?? '')];
  const { id } = agregarSeccion(almacen, 'mesas', 'VIP');
  s().mover([{ id, x: 2, z: 3, giro: 35 }]);
  const antes = lugares(mesas);
  s().cambiarPadre(mesas, id);
  parecidos(lugares(mesas), antes);
  expect(new Set(mesas.map((m) => doc().objetos[m]?.codigo.split('/')[0]))).toEqual(new Set(['VIP-A']));

  const centro = lugarEnTerreno(doc().objetos, id);
  const lejos = (ids: string[]) => lugares(ids).map((p) => Math.hypot(p.x - centro.x, p.z - centro.z));
  const distancias = lejos(mesas);
  s().mover([{ id, giro: 125 }]);
  lejos(mesas).forEach((d, i) => { expect(d).toBeCloseTo(distancias[i] ?? NaN, 2); });
  lugares(mesas).forEach((p) => { expect(p.giro).toBeCloseTo(90, 2); });

  const giradas = lugares(mesas);
  s().cambiarPadre(mesas, null);
  parecidos(lugares(mesas), giradas);
});

test('cambiar la forma no mueve las mesas', () => {
  const mesa = doc().orden[1] ?? '';
  const { id } = agregarSeccion(almacen, 'mesas', 'VIP');
  s().mover([{ id, x: 2, z: 3, giro: 35 }]);
  s().cambiarPadre([mesa], id);
  const antes = lugares([mesa]);
  s().cambiarForma(id, { forma: { t: 'rect', ancho: 14, fondo: 6 }, corrido: { x: 2, z: 0 } });
  s().cambiarForma(id, { forma: { t: 'libre', puntos: [{ x: -4, z: -3 }, { x: 9, z: -3 }, { x: 3, z: 6 }] }, corrido: { x: 0, z: 0 } });
  parecidos(lugares([mesa]), antes);
});

test('soltar una mesa sobre una sección la mete, y fuera la saca', () => {
  const mesa = doc().orden[1] ?? '';
  const { id } = agregarSeccion(almacen, 'mesas', 'VIP');
  s().mover([{ id, x: 2.5, z: 4.5 }]);
  expect(sueltasEncima(doc(), id)).toContain(mesa);
  ubicarEnSecciones(almacen, [mesa]);
  expect(doc().objetos[mesa]?.padre).toBe(id);
  s().mover([{ id: mesa, x: 15, z: 0 }]);
  ubicarEnSecciones(almacen, [mesa]);
  expect(doc().objetos[mesa]?.padre).toBeNull();
});

test('elegir una mesa de una sección entra a ella; eliminar pregunta por las mesas', () => {
  const comandos = crearComandos(almacen, sesion);
  const mesa = doc().orden[1] ?? '';
  const { id } = agregarSeccion(almacen, 'mesas', 'VIP');
  s().cambiarPadre([mesa], id);
  sesion.getState().elegir([mesa]);
  expect(sesion.getState().dentro).toBe(id);
  sesion.getState().elegir([id]);
  expect(sesion.getState().dentro).toBeNull();
  expect(comandos.tieneMesas()).toBe(true);
  const antes = lugares([mesa]);
  comandos.eliminar('soltar');
  parecidos(lugares([mesa]), antes);
});
