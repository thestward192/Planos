import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { estaDentro } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import { crearAlmacen } from '../estado/almacen';
import { documentoNuevo } from '../dominio/documentoNuevo';
import { cambiosDeTipo, conTipo } from './cambiarTipo';
import { puestosQueCaben } from './contrato';
import { CATALOGO, piezaDeCatalogo } from './indice';
import { piezaDeMuestra } from './ocupados';

const MESAS = [...CATALOGO.values()].filter((d) => d.familia === 'mesas');
const ORIGEN = { x: 0, z: 0, giro: 0 };

test.each([...CATALOGO.keys()])('%s tiene su miniatura (npm run miniaturas)', (tipo) => {
  expect(existsSync(`public/miniaturas/${tipo}.webp`)).toBe(true);
});

test.each(MESAS.map((d) => [d.tipo, d] as const))('%s: sus puestos quedan dentro de su huella, en todas las medidas', (_, def) => {
  for (const cual of ['min', 'base', 'max'] as const) {
    const p = piezaDeMuestra(def.tipo);
    p.medidas = Object.fromEntries(Object.entries(def.medidas).map(([k, m]) => [k, m[cual]]));
    const caben = puestosQueCaben(def, p);
    expect(caben).toBeGreaterThan(0);
    // Los valores iniciales nunca piden más de lo que cabe
    if (cual === 'base') expect(caben).toBeGreaterThanOrEqual(def.asientoBase?.cantidad ?? 0);
    if (p.asientos) p.asientos = { ...p.asientos, cantidad: caben };
    const borde = bordeDeHuella(def.huella(p), ORIGEN);
    for (const a of def.asientos?.(p) ?? []) expect(estaDentro(borde, a)).toBe(true);
  }
});

test('la tarima propia sube los puestos', () => {
  for (const def of MESAS) {
    const p = piezaDeMuestra(def.tipo);
    const antes = def.asientos?.(p)[0]?.altura ?? 0;
    p.opciones.tarima = true;
    p.medidas.altoTarima = 0.4;
    expect(def.asientos?.(p)[0]?.altura).toBeCloseTo(antes + 0.4);
  }
});

test('de redonda a rectangular conserva sección, lugar, giro, tela y sillas, y se deshace de una vez', () => {
  const almacen = crearAlmacen(documentoNuevo({ nombre: 'Prueba' }));
  const s = () => almacen.getState();
  const padre = s().agregarSector({ nombre: 'VIP', x: 2, z: 3, color: '#fff', contorno: { t: 'rect', ancho: 9, fondo: 9 }, contenido: null });
  const id = s().agregarPieza(piezaDeCatalogo('mesa.redonda', { nombre: 'Mesa 1', x: 1, z: 2, giro: 45, padre }));
  s().cambiarPieza(id, { estilo: { tela: 'noche' }, asientos: { cantidad: 5 } });
  const antes = s().documento.objetos[id];
  if (antes?.clase !== 'pieza') throw new Error('Falta la mesa');
  s().cambiarPieza(id, cambiosDeTipo(antes, 'mesa.rectangular'));
  expect(s().documento.objetos[id]).toMatchObject({
    tipo: 'mesa.rectangular', nombre: 'Mesa 1', codigo: antes.codigo, padre, x: 1, z: 2, giro: 45,
    estilo: { tela: 'noche' }, opciones: { cordon: true }, asientos: { tipo: 'asiento.sillon', cantidad: 5 },
  });
  expect(s().documento.objetos[id]).not.toHaveProperty('medidas.diametro');
  s().deshacer();
  expect(s().documento.objetos[id]).toEqual(antes);
});

test('cada mesa recibe la clase de asiento que le sirve y solo los que caben', () => {
  const redonda = { ...piezaDeMuestra('mesa.redonda'), asientos: { tipo: 'asiento.sillon', cantidad: 7, disposicion: 'repartidas' } };
  expect(conTipo(redonda, 'mesa.cuadrada')).toMatchObject({ nombre: 'Mesa cuadrada', asientos: { tipo: 'asiento.sillon', cantidad: 4 } });
  expect(conTipo(redonda, 'mesa.coctelera').asientos).toMatchObject({ tipo: 'asiento.banco', cantidad: 4 });
  const lounge = conTipo(redonda, 'mesa.lounge');
  expect(lounge.asientos).toMatchObject({ tipo: 'integrado', cantidad: 8 });
  expect(lounge.estilo).toEqual({ tela: 'coral' });
  expect(conTipo(lounge, 'mesa.redonda').asientos?.tipo).toBe('asiento.sillon');
});
