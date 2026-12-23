import { beforeEach, expect, test } from 'vitest';
import { lugarEnTerreno } from '../dominio/geometria';
import { esquemaDocumento } from '../dominio/esquemas';
import { almacenDeEjemplo } from './ejemplo';
import { type ContenidoMesas, mesasDe, previaDeForma } from './llenado';
import { agregarSeccion } from './secciones';

let almacen = almacenDeEjemplo();
let id = '';
const s = () => almacen.getState();
const doc = () => s().documento;
const contenido = () => {
  const o = doc().objetos[id];
  if (o?.clase !== 'sector' || o.contenido?.t !== 'mesas') throw new Error('Sin mesas');
  return o.contenido;
};
const poner = (cambios: Partial<ContenidoMesas>, grupo?: string) => {
  s().cambiarSector(id, { contenido: { ...contenido(), ...cambios } }, grupo ? { grupo } : undefined);
};
const mesas = () => [...mesasDe(doc(), id).automaticas, ...mesasDe(doc(), id).fijas];
const codigos = () => mesas().map((m) => Number(m.codigo.split('/M')[1])).sort((a, b) => a - b);
const medir = (ancho: number, fondo: number) => {
  s().cambiarForma(id, { forma: { t: 'rect', ancho, fondo }, corrido: { x: 0, z: 0 } });
};
const SIN_CORDON = { medidas: { diametro: 1.5, alto: 0.75 }, estilo: { tela: 'noche' }, opciones: { cordon: false } };
const seguidos = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Terreno vacío con una sección de 12 × 10 m que llena sola: 6 mesas. */
beforeEach(() => {
  almacen = almacenDeEjemplo();
  s().quitar([...doc().orden], 'borrar');
  id = agregarSeccion(almacen, 'mesas', 'VIP').id;
  medir(12, 10);
  s().abrir(doc());
  poner({ automatico: true, margen: 0, separacion: 0.6, plantilla: SIN_CORDON });
});

test('llena en un solo paso, con códigos seguidos y el diseño elegido', () => {
  expect(mesas()).toHaveLength(6);
  expect(codigos()).toEqual(seguidos(6));
  expect(mesas()[0]).toMatchObject({ nombre: 'Mesa 1', estilo: { tela: 'noche' }, codigo: 'VIP-A/M1' });
  expect(esquemaDocumento.safeParse(doc()).success).toBe(true);
  s().deshacer();
  expect(mesas()).toHaveLength(0);
  expect(s().puedeDeshacer).toBe(false);
});

test('cambiar la forma o la separación reacomoda sin cambiar los códigos', () => {
  const ids = mesas().map((m) => m.id);
  poner({ separacion: 0 });
  expect(mesas()).toHaveLength(9);
  medir(12, 7);
  expect(mesas().map((m) => m.id)).toEqual(ids);
  expect(codigos()).toEqual(seguidos(6));
});

test('un deslizador es un paso y no gasta números', () => {
  for (const separacion of [0, 2, 0.1, 3, 0]) poner({ separacion }, 'separacion');
  s().cerrarGrupo();
  expect(codigos()).toEqual(seguidos(9));
  s().deshacer();
  expect(mesas()).toHaveLength(6);
  expect(contenido().separacion).toBe(0.6);
});

test('el número de una mesa que borró la persona no se vuelve a usar', () => {
  const ultima = mesas().find((m) => m.codigo.endsWith('/M6'));
  s().quitar([ultima?.id ?? ''], 'borrar');
  poner({ separacion: 0.5 });
  expect(codigos()).toEqual([1, 2, 3, 4, 5, 7]);
});

test('lo movido, cambiado o bloqueado a mano se queda como está', () => {
  const [a, b, c] = mesas();
  if (!a || !b || !c) throw new Error('Faltan mesas');
  s().mover([{ id: a.id, x: a.x + 0.3 }]);
  s().cambiarPieza(b.id, { estilo: { tela: 'coral' } });
  s().cambiarPieza(c.id, { bloqueado: true });
  const antes = [a, b, c].map((m) => doc().objetos[m.id]);
  poner({ plantilla: { ...SIN_CORDON, estilo: { tela: 'hueso' } }, patron: 'intercalado' });
  expect([a, b, c].map((m) => doc().objetos[m.id])).toEqual(antes);
  medir(5, 5);
  expect(mesasDe(doc(), id).fijas).toHaveLength(3);

  medir(12, 10);
  s().acomodarTodas(id);
  expect(mesasDe(doc(), id).fijas.map((m) => m.id)).toEqual([c.id]);
  expect(doc().objetos[b.id]).toMatchObject({ estilo: { tela: 'hueso' } });
});

test('cantidad exacta cuenta también las puestas a mano', () => {
  const [a] = mesas();
  s().mover([{ id: a?.id ?? '', giro: 10 }]);
  poner({ cantidad: 4 });
  expect(mesas()).toHaveLength(4);
  poner({ cantidad: 50 });
  expect(mesas()).toHaveLength(6);
  poner({ cantidad: 0 });
  expect(mesas()).toHaveLength(1);
});

test('mover la sección lleva las mesas; con "mirar al escenario" siguen al escenario', () => {
  const lugares = () => mesas().map((m) => lugarEnTerreno(doc().objetos, m.id));
  const antes = lugares();
  const sector = doc().objetos[id];
  s().mover([{ id, x: (sector?.x ?? 0) + 2 }]);
  lugares().forEach((p, i) => { expect(p.x).toBeCloseTo((antes[i]?.x ?? NaN) + 2, 2); });

  const escenario = s().agregarPieza({
    nombre: 'Escenario', tipo: 'escenario.dj', x: 2, z: -11, medidas: { ancho: 12, fondo: 6 }, estilo: {}, opciones: {},
  });
  poner({ orientar: true });
  const giros = mesas().map((m) => m.giro);
  s().mover([{ id: escenario, x: -10 }]);
  expect(mesas().map((m) => m.giro)).not.toEqual(giros);
  // Reacomodar no cuenta como tocarlas a mano
  expect(mesasDe(doc(), id).fijas).toHaveLength(0);
});

test('la vista previa no toca el documento', () => {
  const antes = doc();
  const previa = previaDeForma(antes, id, { forma: { t: 'rect', ancho: 16, fondo: 14 }, corrido: { x: 0, z: 0 } });
  expect(mesasDe(previa, id).automaticas.length).toBeGreaterThan(6);
  expect(doc()).toBe(antes);
});
