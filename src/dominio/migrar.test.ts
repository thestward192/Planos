import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { crearAlmacen } from '../estado/almacen';
import { documentoNuevo } from './documentoNuevo';
import { leerDocumento, migrar } from './migrar';
import type { Documento } from './tipos';

/** Sale del botón Datos del prototipo, con dos mesas agregadas y una girada. */
const textoV1 = readFileSync('pruebas/datos/prototipo-v1.json', 'utf8');

function abrir(datos: unknown): Documento {
  const r = migrar(datos);
  if (!r.ok) throw new Error(r.detalles.join('\n'));
  return r.documento;
}

test('importa un diseño del prototipo', () => {
  const doc = abrir(JSON.parse(textoV1));
  const piezas = doc.orden.map((id) => doc.objetos[id]);
  expect(piezas.map((p) => p?.codigo)).toEqual(['ESC-1', 'VIP-A/M1', 'VIP-A/M2', 'VIP-A/M3']);
  expect(piezas[0]).toMatchObject({
    tipo: 'escenario.dj', x: 0, z: -8,
    medidas: { ancho: 12, fondo: 8, alto: 1.2, torre: 6.5 }, estilo: { luces: 'atardecer' },
  });
  expect(piezas[1]).toMatchObject({
    nombre: 'Mesa 1', tipo: 'mesa.redonda', x: 2.5, z: 4.5,
    medidas: { diametro: 1.5, alto: 0.75 }, estilo: { tela: 'coral' }, opciones: { cordon: true },
    asientos: { cantidad: 6 },
  });
  expect(piezas[3]?.giro).toBe(30);
  expect(doc.terreno.contorno).toContainEqual({ x: 20, z: 15 });
  expect(doc.ambiente.hora).toBe(21);
});

test('lo importado sigue la numeración sin repetir códigos', () => {
  const almacen = crearAlmacen(abrir(JSON.parse(textoV1)));
  const { documento, duplicar, agregarSector } = almacen.getState();
  const [copia = ''] = duplicar([documento.orden[3] ?? '']);
  const sector = agregarSector({
    serie: 'VIP', nombre: 'VIP', x: 0, z: 0, color: '#888888', contenido: null,
    contorno: { t: 'circulo', radio: 4 },
  });
  const { objetos } = almacen.getState().documento;
  expect(objetos[copia]).toMatchObject({ codigo: 'VIP-A/M4', nombre: 'Mesa 4' });
  expect(objetos[sector]?.codigo).toBe('VIP-B');
});

test('exportar y abrir la versión 2 da lo mismo', () => {
  const doc = abrir(JSON.parse(textoV1));
  expect(leerDocumento(JSON.stringify(doc))).toEqual({ ok: true, documento: doc });
});

test('un archivo malo se rechaza sin lanzar error', () => {
  const v1 = JSON.parse(textoV1) as { objetos: { posicion: unknown }[] };
  if (v1.objetos[0]) v1.objetos[0].posicion = { x: 'a', z: 0 };
  expect(migrar(v1)).toMatchObject({ ok: false, motivo: 'datos-invalidos' });
  expect(leerDocumento('{"version": 2')).toMatchObject({ ok: false, motivo: 'no-es-json' });
  for (const datos of [null, [], {}, { version: 3 }, { version: 'toString' }, { version: 0 }]) {
    expect(migrar(datos)).toMatchObject({ ok: false, motivo: 'version-desconocida' });
  }
});

test('rechaza relaciones rotas entre objetos', () => {
  const almacen = crearAlmacen(documentoNuevo({ nombre: 'P' }));
  const datos = {
    nombre: 'S', x: 0, z: 0, color: '#888888', contenido: null,
    contorno: { t: 'circulo' as const, radio: 4 },
  };
  const a = almacen.getState().agregarSector(datos);
  const b = almacen.getState().agregarSector(datos);
  const romper = (cambio: (doc: Documento) => void) => {
    const doc = structuredClone(almacen.getState().documento);
    cambio(doc);
    return migrar(doc).ok;
  };
  const poner = (doc: Documento, id: string, valor: object) => Object.assign(doc.objetos[id] ?? {}, valor);

  expect(romper(() => undefined)).toBe(true);
  expect(romper((d) => poner(d, b, { codigo: d.objetos[a]?.codigo }))).toBe(false);
  expect(romper((d) => poner(d, a, { padre: 'nadie' }))).toBe(false);
  expect(romper((d) => { poner(d, a, { padre: b }); poner(d, b, { padre: a }); })).toBe(false);
  expect(romper((d) => d.orden.pop())).toBe(false);
});
