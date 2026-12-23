import { beforeEach, describe, expect, test } from 'vitest';
import { problemasDe } from '../catalogo/ocupados';
import { piezaDeCatalogo } from '../catalogo/indice';
import { contornoRectangular } from '../dominio/documentoNuevo';
import { esquemaDocumento } from '../dominio/esquemas';
import type { Sector } from '../dominio/tipos';
import { avisosDe, corregir } from './avisos';
import { almacenDeEjemplo } from './ejemplo';
import { resumenDe } from './resumen';
import { agregarSeccion, cambiosDeTipo, type TipoSeccion } from './secciones';

let almacen = almacenDeEjemplo();
const s = () => almacen.getState();
const total = () => resumenDe(s().documento).total;
const textosDe = () => avisosDe(s().documento).map((a) => a.texto);
const aviso = (parte: string) => avisosDe(s().documento).find((a) => a.texto.includes(parte));
const seccion = (tipo: TipoSeccion, ancho: number, fondo: number, x = 0, z = 0) => {
  const { id } = agregarSeccion(almacen, tipo, { mesas: 'VIP', pie: 'Pie', butacas: 'But' }[tipo]);
  s().cambiarForma(id, { forma: { t: 'rect', ancho, fondo }, corrido: { x: 0, z: 0 } });
  s().mover([{ id, x, z }]);
  return id;
};
const sector = (id: string) => s().documento.objetos[id] as Sector;
const llenar = (id: string, cambios = {}) => {
  const { contenido } = sector(id);
  if (contenido?.t === 'mesas') s().cambiarSector(id, { contenido: { ...contenido, automatico: true, ...cambios } });
};
const mesa = (x: number, z: number, padre: string | null = null) =>
  s().agregarPieza(piezaDeCatalogo('mesa.redonda', { nombre: `Mesa ${String(x)}`, x, z, padre }));
const terreno = (ancho: number, fondo: number) => {
  s().cambiarDocumento({ terreno: { ...s().documento.terreno, contorno: contornoRectangular(ancho, fondo) } });
};

beforeEach(() => {
  almacen = almacenDeEjemplo();
  s().quitar([...s().documento.orden], 'borrar');
  terreno(60, 60);
});

describe('aforo', () => {
  test('de pie: 20 × 30 m son 1.200, y baja con lo que haya encima', () => {
    seccion('pie', 20, 30);
    expect(total()).toMatchObject({ dePie: 1200, sillas: 0 });
    // Una mesa con cordón ocupa un círculo de 1,93 m: 11,7 m²
    const id = mesa(0, 0);
    expect(total()).toMatchObject({ dePie: 1176, sillas: 6, mesas: 1 });
    s().cambiarPieza(id, { oculto: true });
    expect(total()).toMatchObject({ dePie: 1200, sillas: 0, mesas: 0 });
    s().deshacer();
    // El escenario ocupa 16,2 × 9,9 m
    s().agregarPieza(piezaDeCatalogo('escenario.dj', { z: -9 }));
    expect(total().dePie).toBeCloseTo((600 - 16.2 * 9.9 - Math.PI * 1.93 ** 2) * 2, -1);
  });

  test('una sección de mesas encima de la zona de pie le quita su espacio, y dos zonas no cuentan doble', () => {
    seccion('pie', 20, 30);
    seccion('mesas', 10, 6);
    expect(total().dePie).toBe(1080);
    seccion('pie', 20, 30);
    expect(total().dePie).toBe(1080);
  });

  test('sigue la densidad y lo que se sale del terreno no cuenta', () => {
    seccion('pie', 20, 30, 30);
    expect(total().dePie).toBe(600);
    s().cambiarDocumento({ reglas: { ...s().documento.reglas, personasPorM2: 3 } });
    expect(total().dePie).toBe(900);
  });

  test('separa por sección y lo suelto', () => {
    const id = seccion('mesas', 20, 10);
    llenar(id);
    mesa(20, 20);
    const { secciones, sueltas } = resumenDe(s().documento);
    expect(secciones).toMatchObject([{ mesas: 8, sillas: 48, dePie: 0 }]);
    expect(sueltas).toMatchObject({ mesas: 1, sillas: 6 });
    expect(total()).toMatchObject({ mesas: 9, sillas: 54 });
  });
});

test('ingreso por mesa y por persona; al cambiar de tipo no queda un precio que ya no aplica', () => {
  const vip = seccion('mesas', 20, 10);
  llenar(vip);
  s().cambiarSector(vip, { precio: { por: 'mesa', monto: 100_000 } });
  const pie = seccion('pie', 10, 10, 0, 20);
  s().cambiarSector(pie, { precio: { por: 'persona', monto: 5_000 } });
  expect(total().ingreso).toBe(800_000 + 1_000_000);
  s().cambiarSector(vip, { precio: { por: 'persona', monto: 10_000 } });
  expect(total().ingreso).toBe(480_000 + 1_000_000);
  expect(cambiosDeTipo(sector(vip), 'pie')).not.toHaveProperty('precio');
  s().cambiarSector(vip, { precio: { por: 'mesa', monto: 1 } });
  s().cambiarSector(vip, cambiosDeTipo(sector(vip), 'pie'));
  expect(sector(vip).precio).toBeUndefined();
  s().cambiarDocumento({ moneda: 'USD' });
  expect(esquemaDocumento.safeParse(s().documento).success).toBe(true);
});

test('materiales: junta lo igual y mide lo que rodea', () => {
  const pie = seccion('pie', 10, 10);
  mesa(20, 20);
  mesa(-20, 20);
  const lista = Object.fromEntries(resumenDe(s().documento).materiales.map((m) => [m.nombre, m.cantidad]));
  expect(lista['Mesa redonda de 1,5 m']).toBe('2');
  expect(Object.entries(lista).find(([k]) => k.endsWith(' coral'))?.[1]).toBe('12');
  // 40 m de contorno menos la entrada
  expect(lista.Cinta).toBe(`${(40 - (sector(pie).borde?.entradas[0]?.ancho ?? 0)).toFixed(1).replace('.', ',')} m`);
});

describe('avisos', () => {
  test('encimada: se corrige pasándola a un espacio libre, en un paso', () => {
    s().agregarPieza(piezaDeCatalogo('escenario.dj', { nombre: 'Escenario' }));
    const id = mesa(0, 0);
    const a = aviso('se encima con Escenario');
    expect(a).toMatchObject({ nivel: 'rojo', ids: [id], arreglo: { que: 'mover', id } });
    if (a?.arreglo) expect(corregir(almacen, a.arreglo)).toBe(true);
    expect(problemasDe(s().documento).size).toBe(0);
    s().deshacer();
    expect(aviso('se encima con Escenario')).toBeDefined();
    terreno(17, 11);
    if (a?.arreglo) expect(corregir(almacen, a.arreglo)).toBe(false);
  });

  test('fuera del terreno, y una sección afuera con sus mesas es un solo aviso', () => {
    mesa(40, 0);
    expect(textosDe()).toEqual(['Mesa 40 se sale del terreno.']);
    const id = seccion('mesas', 20, 10, 28, 20);
    llenar(id);
    expect(textosDe().filter((t) => t.includes('VIP'))).toEqual(['VIP A se sale del terreno.']);
  });

  test('pasillo angosto: uno por sección, y se corrige con la separación de la guía', () => {
    const id = seccion('mesas', 20, 10);
    llenar(id, { separacion: 0.6 });
    expect(textosDe()).toEqual([]);
    llenar(id, { separacion: 0.2 });
    const [a, ...otros] = avisosDe(s().documento);
    expect(otros).toEqual([]);
    expect(a).toMatchObject({ nivel: 'naranja', arreglo: { que: 'separar', id } });
    if (a?.arreglo) corregir(almacen, a.arreglo);
    expect(textosDe()).toEqual([]);
  });

  test('una mesa movida a mano fuera de su sección se vuelve a acomodar', () => {
    const id = seccion('mesas', 20, 10);
    llenar(id);
    const primera = s().documento.orden.find((o) => s().documento.objetos[o]?.padre === id) ?? '';
    s().mover([{ id: primera, x: -10 }]);
    const a = aviso('se sale de VIP A');
    expect(a).toMatchObject({ nivel: 'rojo', ids: [primera], arreglo: { que: 'acomodar' } });
    if (a?.arreglo) corregir(almacen, a.arreglo);
    expect(textosDe()).toEqual([]);
  });

  test('mesa cerca del escenario, entrada tapada y paso angosto entre secciones', () => {
    s().agregarPieza(piezaDeCatalogo('escenario.dj', { nombre: 'Escenario', z: -20 }));
    const id = mesa(0, -12.1);
    expect(aviso('del escenario')).toMatchObject({ nivel: 'naranja', ids: [id] });
    s().mover([{ id, z: -12 }]);
    expect(aviso('del escenario')).toBeUndefined();

    seccion('pie', 10, 10, 0, 0);
    expect(textosDe()).toEqual([]);
    s().mover([{ id, x: 0, z: 6.5 }]);
    expect(aviso('tapa la entrada de Pie A')).toMatchObject({ nivel: 'rojo', ids: [id] });
    s().mover([{ id, x: 20 }]);
    const otra = seccion('pie', 10, 10, 11, 0);
    expect(aviso('quedan menos de 1,2 m')).toMatchObject({ nivel: 'naranja' });
    s().mover([{ id: otra, x: 10 }]);
    expect(textosDe()).toEqual([]);
    s().mover([{ id: otra, x: 11.2 }]);
    expect(textosDe()).toEqual([]);
  });

  test('sección vacía: dato gris que se llena con un toque; van primero los rojos', () => {
    const id = seccion('mesas', 20, 10);
    mesa(40, 0);
    expect(avisosDe(s().documento).map((a) => a.nivel)).toEqual(['rojo', 'gris']);
    const a = aviso('no tiene mesas');
    if (a?.arreglo) corregir(almacen, a.arreglo);
    expect(aviso('no tiene mesas')).toBeUndefined();
    expect(resumenDe(s().documento).secciones.find((f) => f.sector.id === id)?.mesas).toBe(8);
  });
});

test('con 200 mesas, el resumen y los avisos tardan poco', () => {
  terreno(100, 100);
  const id = seccion('mesas', 90, 70);
  llenar(id, { cantidad: 200, separacion: 0.3 });
  seccion('pie', 90, 90);
  expect(total().mesas).toBe(200);
  const tiempos = Array.from({ length: 5 }, (_, i) => {
    s().cambiarSector(id, { nombre: `VIP ${String(i)}` });
    const inicio = performance.now();
    resumenDe(s().documento);
    avisosDe(s().documento);
    return performance.now() - inicio;
  });
  console.log('Resumen y avisos con 200 mesas (ms):', tiempos.map(Math.round).join(', '));
  expect(Math.min(...tiempos)).toBeLessThan(100);
});
