import { beforeEach, describe, expect, test } from 'vitest';
import { documentoNuevo } from '../dominio/documentoNuevo';
import { esquemaDocumento } from '../dominio/esquemas';
import type { PiezaNueva, SectorNuevo } from './acciones';
import { crearAlmacen } from './almacen';

const mesa = (extra: Partial<PiezaNueva> = {}): PiezaNueva => ({
  nombre: 'Mesa 1',
  tipo: 'mesa.redonda',
  x: 0,
  z: 0,
  medidas: { diametro: 1.5, alto: 0.75 },
  estilo: { tela: 'coral' },
  opciones: { cordon: true },
  asientos: { tipo: 'asiento.sillon', cantidad: 6, disposicion: 'repartidas' },
  ...extra,
});
const vip: SectorNuevo = {
  serie: 'VIP',
  nombre: 'VIP A',
  x: 5,
  z: 3,
  giro: 90,
  contorno: { t: 'rect', ancho: 12, fondo: 10 },
  color: '#888888',
  contenido: null,
};

let almacen: ReturnType<typeof crearAlmacen>;
const s = () => almacen.getState();
const doc = () => s().documento;
const objeto = (id: string) => {
  const o = doc().objetos[id];
  if (!o) throw new Error(`falta ${id}`);
  return o;
};
const codigos = () => doc().orden.map((id) => objeto(id).codigo);

beforeEach(() => {
  almacen = crearAlmacen(documentoNuevo({ nombre: 'Prueba' }));
});

describe('deshacer y rehacer cada acción', () => {
  const casos: Record<string, (ids: { sector: string; m1: string; m2: string }) => void> = {
    agregarPieza: () => s().agregarPieza(mesa()),
    agregarSector: () => s().agregarSector(vip),
    cambiarPieza: ({ m1 }) => { s().cambiarPieza(m1, { medidas: { diametro: 2 }, bloqueado: true }); },
    cambiarSector: ({ sector }) => { s().cambiarSector(sector, { contorno: { t: 'circulo', radio: 6 } }); },
    cambiarDocumento: () => { s().cambiarDocumento({ ambiente: { hora: 12, entorno: 'playa' } }); },
    mover: ({ m1, m2 }) => { s().mover([{ id: m1, x: 2 }, { id: m2, z: 3, giro: 45 }]); },
    'quitar con contenido': ({ sector }) => { s().quitar([sector], 'borrar'); },
    'quitar y soltar': ({ sector }) => { s().quitar([sector], 'soltar'); },
    duplicar: ({ sector }) => s().duplicar([sector]),
    reordenar: ({ m2 }) => { s().reordenar(m2, 0); },
  };

  test.each(Object.entries(casos))('%s', (_nombre, accion) => {
    const sector = s().agregarSector(vip);
    const m1 = s().agregarPieza(mesa({ padre: sector }));
    const m2 = s().agregarPieza(mesa({ padre: sector, x: 3 }));
    const antes = doc();
    accion({ sector, m1, m2 });
    const despues = doc();

    expect(despues).not.toEqual(antes);
    expect(esquemaDocumento.safeParse(despues).error).toBeUndefined();
    s().deshacer();
    expect(doc()).toEqual(antes);
    expect(s().puedeRehacer).toBe(true);
    s().rehacer();
    expect(doc()).toEqual(despues);
    expect(s().puedeRehacer).toBe(false);
  });
});

describe('historial', () => {
  test('un deslizador es un solo paso', () => {
    const id = s().agregarPieza(mesa());
    const antes = doc();
    for (const diametro of [1.6, 1.7, 1.8]) {
      s().cambiarPieza(id, { medidas: { diametro } }, { grupo: 'diametro' });
    }
    s().cerrarGrupo();
    s().cambiarPieza(id, { medidas: { diametro: 2 } }, { grupo: 'diametro' });
    s().deshacer();
    expect(objeto(id)).toMatchObject({ medidas: { diametro: 1.8 } });
    s().deshacer();
    expect(doc()).toEqual(antes);
    s().rehacer();
    expect(objeto(id)).toMatchObject({ medidas: { diametro: 1.8 } });
  });

  test('un grupo une acciones distintas', () => {
    const antes = doc();
    const a = s().agregarPieza(mesa(), { grupo: 'llenado' });
    s().agregarPieza(mesa(), { grupo: 'llenado' });
    s().mover([{ id: a, x: 4 }], { grupo: 'llenado' });
    s().quitar([a], 'borrar', { grupo: 'llenado' });
    const despues = doc();
    s().deshacer();
    expect(doc()).toEqual(antes);
    expect(s().puedeDeshacer).toBe(false);
    s().rehacer();
    expect(doc()).toEqual(despues);
  });

  test('volver al valor inicial no deja un paso vacío', () => {
    const id = s().agregarPieza(mesa());
    s().mover([{ id, x: 5 }], { grupo: 'g' });
    s().mover([{ id, x: 0 }], { grupo: 'g' });
    s().cerrarGrupo();
    s().deshacer();
    expect(doc().orden).toEqual([]);
  });

  test('una acción sin efecto no cuenta y una nueva borra lo rehacible', () => {
    const id = s().agregarPieza(mesa());
    s().mover([{ id, x: 1 }]);
    s().deshacer();
    s().mover([{ id, x: 0 }]);
    expect(s().puedeRehacer).toBe(true);
    s().mover([{ id, x: 9 }]);
    expect(s().puedeRehacer).toBe(false);
  });

  test('guarda 100 pasos y abrir lo vacía', () => {
    const id = s().agregarPieza(mesa());
    for (let x = 1; x <= 120; x++) s().mover([{ id, x }]);
    for (let i = 0; i < 150; i++) s().deshacer();
    expect(objeto(id).x).toBe(20);
    s().rehacer();
    s().abrir(documentoNuevo({ nombre: 'Otro' }));
    expect(s()).toMatchObject({ puedeDeshacer: false, puedeRehacer: false });
  });
});

describe('códigos', () => {
  test('un número borrado no se vuelve a usar', () => {
    const padre = s().agregarSector(vip);
    s().agregarPieza(mesa({ padre }));
    const dos = s().agregarPieza(mesa({ padre }));
    s().quitar([dos], 'borrar');
    s().agregarPieza(mesa({ padre }));
    expect(codigos()).toEqual(['VIP-A', 'VIP-A/M1', 'VIP-A/M3']);
  });

  test('duplicar un sector con mesas da ids y códigos nuevos a todo', () => {
    const sector = s().agregarSector(vip);
    const m1 = s().agregarPieza(mesa({ padre: sector, x: 1 }));
    s().agregarPieza(mesa({ padre: sector, x: 4, nombre: 'Mesa de Ana' }));
    // La mesa ya va con su sector: no debe copiarse dos veces.
    const [copia = ''] = s().duplicar([m1, sector], { x: 14, z: 0 });

    expect(doc().orden).toHaveLength(6);
    expect(new Set(codigos()).size).toBe(6);
    expect(codigos().slice(3)).toEqual(['VIP-B', 'VIP-B/M1', 'VIP-B/M2']);
    expect(objeto(copia)).toMatchObject({ nombre: 'VIP B', x: 19, z: 3, giro: 90 });
    const hijas = doc().orden.map(objeto).filter((o) => o.padre === copia);
    expect(hijas.map((h) => [h.nombre, h.x])).toEqual([['Mesa 1', 1], ['Mesa de Ana', 4]]);
  });

  test('duplicar una mesa sigue la numeración de su sector', () => {
    const padre = s().agregarSector(vip);
    const [copia = ''] = s().duplicar([s().agregarPieza(mesa({ padre }))]);
    expect(objeto(copia)).toMatchObject({ codigo: 'VIP-A/M2', nombre: 'Mesa 2', padre });
  });
});

test('soltar las mesas de un sector girado las deja en el mismo lugar', () => {
  const padre = s().agregarSector(vip);
  const id = s().agregarPieza(mesa({ padre, x: 2, z: 1, giro: 100 }));
  s().quitar([padre], 'soltar');
  const suelta = objeto(id);
  expect(suelta).toMatchObject({ padre: null, giro: -170, codigo: 'VIP-A/M1' });
  // Girar 90° lleva +X a -Z y +Z a +X.
  expect(suelta.x).toBeCloseTo(6);
  expect(suelta.z).toBeCloseTo(1);
});

test('mover a mano fija la mesa; mover su sector no', () => {
  const padre = s().agregarSector(vip);
  const id = s().agregarPieza(mesa({ padre }));
  s().mover([{ id: padre, x: 8 }]);
  expect(objeto(id)).not.toHaveProperty('fijada');
  s().mover([{ id, x: 1 }]);
  expect(objeto(id)).toMatchObject({ fijada: true });
});

test('un valor inválido no entra al documento ni al historial', () => {
  const id = s().agregarPieza(mesa());
  const antes = doc();
  expect(() => { s().mover([{ id, x: NaN }]); }).toThrow();
  expect(() => { s().cambiarPieza(id, { medidas: { diametro: Infinity } }); }).toThrow();
  expect(() => { s().cambiarDocumento({ ambiente: { hora: 30, entorno: 'playa' } }); }).toThrow();
  expect(() => s().agregarPieza(mesa({ padre: id }))).toThrow();
  expect(doc()).toBe(antes);
  s().deshacer();
  expect(doc().orden).toEqual([]);
});

test('cambiar une las medidas y no toca los demás objetos', () => {
  const a = s().agregarPieza(mesa());
  const b = s().agregarPieza(mesa());
  const otra = objeto(b);
  s().cambiarPieza(a, { medidas: { diametro: 2 }, asientos: { cantidad: 8 } });
  expect(objeto(a)).toMatchObject({
    medidas: { diametro: 2, alto: 0.75 },
    asientos: { tipo: 'asiento.sillon', cantidad: 8 },
  });
  expect(objeto(b)).toBe(otra);
  s().cambiarPieza(a, { asientos: undefined });
  expect(objeto(a)).not.toHaveProperty('asientos');
});
