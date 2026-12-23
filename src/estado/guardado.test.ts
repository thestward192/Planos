import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Documento } from '../dominio/tipos';
import { almacenDeEjemplo } from './ejemplo';
import { crearGuardado, type Deposito } from './guardado';
import type { Guardado } from './proyectos';

/** Base de datos de mentira, compartida por varias "pestañas". */
function depositoDePrueba(inicial: Documento) {
  let fila = { documento: inicial, revision: 1 };
  const oyentes = new Set<(r: number) => void>();
  const copias: Documento[] = [];
  let rescates: Documento[] = [];
  const d = {
    falla: false,
    eliminado: false,
    copias,
    rescates: () => rescates,
    fila: () => fila,
    guardar: vi.fn(async (documento: Documento, base: number): Promise<Guardado> => {
      await Promise.resolve();
      if (d.falla) throw new Error('sin espacio');
      if (d.eliminado) return { ok: false, motivo: 'eliminado' };
      if (base !== fila.revision) return { ok: false, motivo: 'cambio' };
      fila = { documento, revision: base + 1 };
      oyentes.forEach((o) => { o(fila.revision); });
      return { ok: true, revision: fila.revision };
    }),
    leer: () => Promise.resolve(fila),
    copiar: (doc: Documento) => Promise.resolve(copias.push(doc)),
    vigilar: (_: string, o: (r: number) => void) => {
      oyentes.add(o);
      return () => { oyentes.delete(o); };
    },
    ponerRescate: (doc: Documento) => rescates.push(doc) > 0,
    borrarRescate: () => { rescates = []; },
  } satisfies Deposito & Record<string, unknown>;
  return d;
}

let deposito: ReturnType<typeof depositoDePrueba>;
let inicial: Documento;
const pestana = () => {
  const almacen = almacenDeEjemplo();
  almacen.getState().abrir(inicial);
  const guardado = crearGuardado({ almacen, revision: 1, deposito });
  const cerrar = guardado.conectar();
  return {
    guardado, cerrar, almacen,
    nombrar: (nombre: string) => { almacen.getState().cambiarDocumento({ nombre }); },
    nombre: () => almacen.getState().documento.nombre,
    estado: () => guardado.estado.getState().estado,
  };
};
const pasar = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  inicial = almacenDeEjemplo().getState().documento;
  deposito = depositoDePrueba(inicial);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('guarda una sola vez, 800 ms después del último cambio', async () => {
  const a = pestana();
  a.nombrar('Uno');
  await pasar(500);
  a.nombrar('Dos');
  await pasar(799);
  expect(deposito.guardar).not.toHaveBeenCalled();
  expect(a.estado()).toBe('pendiente');
  await pasar(1);
  expect(deposito.guardar).toHaveBeenCalledTimes(1);
  expect(deposito.fila().documento.nombre).toBe('Dos');
  expect(a.estado()).toBe('guardado');
});

test('la otra pestaña se actualiza si no tenía cambios', async () => {
  const [a, b] = [pestana(), pestana()];
  a.nombrar('De A');
  await pasar(800);
  expect(b.nombre()).toBe('De A');
  b.nombrar('De B');
  await pasar(800);
  expect(a.nombre()).toBe('De B');
  expect(deposito.fila().revision).toBe(3);
});

test('dos pestañas con cambios no se pisan', async () => {
  const [a, b] = [pestana(), pestana()];
  a.nombrar('De A');
  await pasar(400);
  b.nombrar('De B');
  await pasar(2000);
  expect(deposito.fila().documento.nombre).toBe('De A');
  expect(b.estado()).toBe('cambio');
  expect(b.nombre()).toBe('De B');
  // Seguir trabajando tampoco pisa
  b.nombrar('De B otra vez');
  await pasar(2000);
  expect(deposito.fila().documento.nombre).toBe('De A');
  expect(await b.guardado.abrirLoNuevo()).toBe(true);
  expect(b.nombre()).toBe('De A');
  expect(b.estado()).toBe('guardado');
});

test('salir con un conflicto sin resolver deja lo suyo en una copia', async () => {
  const [a, b] = [pestana(), pestana()];
  a.nombrar('De A');
  b.nombrar('De B');
  await pasar(1000);
  b.cerrar();
  await pasar(0);
  expect(deposito.copias.map((d) => d.nombre)).toEqual(['De B']);
});

test('si falla, avisa y vuelve a intentar', async () => {
  const a = pestana();
  deposito.falla = true;
  a.nombrar('Con error');
  await pasar(800);
  expect(a.estado()).toBe('error');
  deposito.falla = false;
  await pasar(5000);
  expect(a.estado()).toBe('guardado');
  expect(deposito.fila().documento.nombre).toBe('Con error');
});

test('un proyecto eliminado en otra pestaña no revive solo', async () => {
  const a = pestana();
  deposito.eliminado = true;
  a.nombrar('Tarde');
  await pasar(800);
  expect(a.estado()).toBe('eliminado');
  a.guardado.descartar();
  a.cerrar();
  await pasar(0);
  expect(deposito.copias).toEqual([]);
});

test('salir guarda lo pendiente, y cerrar la página deja un rescate', async () => {
  const a = pestana();
  a.nombrar('Rápido');
  a.guardado.rescatar();
  expect(deposito.rescates().map((d) => d.nombre)).toEqual(['Rápido']);
  a.cerrar();
  await pasar(0);
  expect(deposito.fila().documento.nombre).toBe('Rápido');
  expect(deposito.rescates()).toEqual([]);
});
