import { CATALOGO } from '../catalogo/indice';
import { ocupadosDe, problemasDe, seccionesDe } from '../catalogo/ocupados';
import { agruparPor } from '../dominio/agrupar';
import { pasosDeEntrada } from '../dominio/borde';
import { lugarEnTerreno, salirDePadre } from '../dominio/geometria';
import type { Huella } from '../dominio/huella';
import { primerLugarLibre } from '../dominio/lugarLibre';
import { recordar } from '../dominio/memoria';
import { escribirNumero } from '../dominio/numeros';
import { type Ocupado, pasoAngosto, seAcercan } from '../dominio/problemas';
import type { Documento, Sector } from '../dominio/tipos';
import { textos } from '../textos/es';
import type { AlmacenVivo } from './almacen';
import { mesasDe } from './llenado';
import { resumenDe } from './resumen';
import { todoOcupado } from './secciones';

export type Nivel = 'rojo' | 'naranja' | 'gris';
export type Arreglo = 'llenar' | 'separar' | 'acomodar' | 'mover';

export interface Aviso {
  clave: string;
  nivel: Nivel;
  texto: string;
  /** Lo que se selecciona al tocarlo. */
  ids: string[];
  /** `id`: la sección o la pieza que se corrige. */
  arreglo?: { que: Arreglo; id: string };
}

const t = textos.resumen.aviso;
/** Perdona redondeos: una mesa puesta justo a la distancia pedida está bien. */
const NADA = 0.005;
/** Espacio libre que necesita una entrada, a cada lado. */
const PASO_DE_ENTRADA = 1;

/**
 * Todo lo que conviene revisar, de lo más a lo menos importante. Es una guía: nunca impide nada.
 * Lo que se repite dentro de una sección es un solo aviso.
 */
export const avisosDe = recordar((doc: Documento): Aviso[] => {
  const { objetos, reglas } = doc;
  const avisos: Aviso[] = [];
  const nombre = (id: string) => objetos[id]?.nombre ?? id;
  const sectorDe = (id: string): Sector | undefined => {
    const o = objetos[id];
    return o?.clase === 'sector' ? o : undefined;
  };
  /** Las piezas de una sección se avisan juntas. */
  const grupoDe = (id: string) => objetos[id]?.padre ?? id;
  const seLlena = (id: string) => {
    const s = sectorDe(id);
    return s !== undefined && !s.bloqueado && s.contenido?.t === 'mesas' && s.contenido.automatico === true ? s.contenido : null;
  };
  const acomodar = (id: string): Pick<Aviso, 'arreglo'> =>
    (seLlena(id) && mesasDe(doc, id).fijas.some((m) => m.fijada) ? { arreglo: { que: 'acomodar', id } } : {});
  const mover = (id: string | undefined): Pick<Aviso, 'arreglo'> => {
    const o = id === undefined ? undefined : objetos[id];
    return o?.clase === 'pieza' && o.padre === null && !o.bloqueado ? { arreglo: { que: 'mover', id: o.id } } : {};
  };

  /** Junta parejas por sección: `en` recibe las parejas de cada par de grupos. */
  function agrupar(parejas: [string, string][], en: (pares: [string, string][], a: string, b: string) => void) {
    const grupos = agruparPor(parejas, ([a, b]) => [grupoDe(a), grupoDe(b)].sort().join('|'));
    for (const pares of grupos.values()) {
      const [a = '', b = ''] = pares[0] ?? [];
      en(pares, grupoDe(a), grupoDe(b));
    }
  }

  const problemas = problemasDe(doc);
  const encimadas: [string, string][] = [];
  const fuera: string[] = [];
  const fueraDeSeccion: string[] = [];
  for (const [id, p] of problemas) {
    for (const otra of p.encimadaCon) if (id < otra) encimadas.push([id, otra]);
    if (p.fuera) fuera.push(id);
    if (p.fueraDeSeccion) fueraDeSeccion.push(id);
  }

  agrupar(encimadas, (pares, ga, gb) => {
    const ids = [...new Set(pares.flat())];
    const base = { clave: `encimadas:${ga}:${gb}`, nivel: 'rojo' as const, ids };
    const [a, b] = pares[0] ?? ['', ''];
    if (sectorDe(a) && sectorDe(b)) avisos.push({ ...base, texto: t.seccionesEncimadas(nombre(a), nombre(b)) });
    else if (ga === gb) {
      const texto = pares.length === 1 ? t.encimadas(nombre(a), nombre(b)) : t.variasEncimadas(ids.length, nombre(ga));
      avisos.push({ ...base, texto, ...acomodar(ga) });
    } else {
      // La que se mueve es la más pequeña de las sueltas: antes una mesa que el escenario
      const suelta = [a, b].filter((id) => objetos[id]?.padre === null)
        .sort((x, y) => Number(esEscenario(doc, x)) - Number(esEscenario(doc, y)))[0];
      const comun = pares.length > 1 ? [a, b].find((id) => pares.every((p) => p.includes(id))) : undefined;
      // Lleva a lo que hay que mover, no a lo que está debajo
      const [una, otra] = a === suelta ? [a, b] : [b, a];
      const aMover = pares.length === 1 ? [una] : ids.filter((id) => id !== comun);
      const texto = pares.length === 1
        ? t.encimadas(nombre(una), nombre(otra))
        : t.variasSobre(aMover.length, nombre(comun ?? ga));
      const seccion = [ga, gb].find((g) => sectorDe(g));
      avisos.push({ ...base, ids: aMover, texto, ...(seccion && seLlena(seccion) ? acomodar(seccion)
        : pares.length === 1 && suelta && !esEscenario(doc, suelta) ? mover(suelta) : {}) });
    }
  });
  for (const [grupo, ids] of agruparPor(fuera, grupoDe)) {
    const deSeccion = ids.filter((id) => id !== grupo);
    if (deSeccion.length < ids.length) {
      avisos.push({ clave: `fuera:${grupo}`, nivel: 'rojo', texto: t.fuera(nombre(grupo)), ids: [grupo], ...mover(grupo) });
    } else {
      avisos.push({ clave: `fuera:${grupo}`, nivel: 'rojo', texto: t.variasFuera(ids.length, nombre(grupo)), ids });
    }
  }
  for (const [grupo, ids] of agruparPor(fueraDeSeccion, grupoDe)) {
    avisos.push({ clave: `seccion:${grupo}`, nivel: 'rojo', texto: t.fueraDeSeccion(ids.length, nombre(grupo)), ids, ...acomodar(grupo) });
  }

  const ocupados = ocupadosDe(doc);
  const secciones = seccionesDe(doc);
  for (const { id } of secciones) {
    const s = sectorDe(id);
    if (!s?.borde) continue;
    const lugar = lugarEnTerreno(objetos, id);
    const pasos = pasosDeEntrada(s.contorno, s.borde, PASO_DE_ENTRADA).map(({ ancho, fondo, lugar: l }) => ({
      huella: { forma: { t: 'rect', ancho, fondo } } satisfies Huella, lugar: salirDePadre(l, lugar),
    }));
    const tapan = ocupados.filter((o) => pasos.some((paso) => seAcercan(o, paso, -2 * NADA))).map((o) => o.id);
    if (tapan.length === 0) continue;
    avisos.push({
      clave: `entrada:${id}`, nivel: 'rojo', ids: tapan,
      texto: tapan.length === 1 ? t.entrada(nombre(tapan[0] ?? ''), s.nombre) : t.variasEntrada(tapan.length, s.nombre),
    });
  }

  const mesas = ocupados.filter((o) => familiaDe(doc, o.id) === 'mesas');
  const pasillo = escribirNumero(reglas.pasilloMesas);
  agrupar(cercanas(mesas, reglas.pasilloMesas - NADA, problemas), (pares, ga, gb) => {
    const ids = [...new Set(pares.flat())];
    const [a, b] = pares[0] ?? ['', ''];
    const contenido = ga === gb ? seLlena(ga) : null;
    avisos.push({
      clave: `pasillo:${ga}:${gb}`, nivel: 'naranja', ids,
      texto: ga === gb && pares.length > 1 ? t.pasilloEn(ids.length, nombre(ga), pasillo) : t.pasillo(nombre(a), nombre(b), pasillo),
      ...(contenido && (contenido.separacion < reglas.pasilloMesas ? { arreglo: { que: 'separar', id: ga } } : acomodar(ga))),
    });
  });
  const entreSecciones = escribirNumero(reglas.pasilloPrincipal);
  secciones.forEach((a, i) => {
    for (const b of secciones.slice(i + 1)) {
      if (!pasoAngosto(a.contorno, b.contorno, reglas.pasilloPrincipal - NADA)) continue;
      avisos.push({
        clave: `paso:${a.id}:${b.id}`, nivel: 'naranja', ids: [a.id, b.id],
        texto: t.pasillo(nombre(a.id), nombre(b.id), entreSecciones),
      });
    }
  });

  const tarimas = ocupados.filter((o) => esEscenario(doc, o.id)).map((o) => ({ ...o, huella: tarimaDe(doc, o) }));
  const cerca = mesas.filter((m) => tarimas.some((e) => seAcercan(m, e, reglas.distanciaEscenario - NADA)));
  const lejos = escribirNumero(reglas.distanciaEscenario);
  for (const [grupo, suyas] of agruparPor(cerca, (m) => grupoDe(m.id))) {
    avisos.push({
      clave: `escenario:${grupo}`, nivel: 'naranja', ids: suyas.map((m) => m.id),
      texto: suyas[0]?.id === grupo ? t.escenario(nombre(grupo), lejos) : t.variasEscenario(suyas.length, nombre(grupo), lejos),
    });
  }

  for (const { sector, mesas: cuantas, dePie } of resumenDe(doc).secciones) {
    const dato = { clave: `dato:${sector.id}`, nivel: 'gris' as const, ids: [sector.id] };
    const que = sector.contenido?.t;
    if (que === 'mesas' && cuantas === 0) {
      avisos.push({ ...dato, texto: t.vacia(sector.nombre), ...(!sector.bloqueado && !seLlena(sector.id) && { arreglo: { que: 'llenar' as const, id: sector.id } }) });
    }
    if (que === 'pie' && dePie === 0) avisos.push({ ...dato, texto: t.sinEspacio(sector.nombre) });
    if (que === 'butacas') avisos.push({ ...dato, texto: t.butacas(sector.nombre) });
  }
  const orden: Nivel[] = ['rojo', 'naranja', 'gris'];
  return avisos.sort((a, b) => orden.indexOf(a.nivel) - orden.indexOf(b.nivel));
});

function familiaDe({ objetos }: Documento, id: string) {
  const o = objetos[id];
  return o?.clase === 'pieza' ? CATALOGO.get(o.tipo)?.familia : undefined;
}
const esEscenario = (doc: Documento, id: string) => familiaDe(doc, id) === 'escenarios';

/** Solo la tarima, sin parlantes ni gradas: es desde donde el plano mide la distancia. */
function tarimaDe({ objetos }: Documento, { id, huella }: Ocupado): Huella {
  const o = objetos[id];
  const { ancho, fondo } = o?.clase === 'pieza' ? o.medidas : {};
  return ancho !== undefined && fondo !== undefined ? { forma: { t: 'rect', ancho, fondo } } : huella;
}

/** Parejas de mesas con poco pasillo que no están encimadas. */
function cercanas(mesas: Ocupado[], metros: number, problemas: ReturnType<typeof problemasDe>): [string, string][] {
  return mesas.flatMap((a, i) => mesas.slice(i + 1).flatMap((b): [string, string][] =>
    (seAcercan(a, b, metros) && !problemas.get(a.id)?.encimadaCon.includes(b.id) ? [[a.id, b.id]] : [])));
}

/** Corrige lo que dice el aviso, en un solo paso. Devuelve false si no hubo dónde. */
export function corregir(almacen: AlmacenVivo, { que, id }: NonNullable<Aviso['arreglo']>): boolean {
  const { documento, cambiarSector, acomodarTodas, mover } = almacen.getState();
  const o = documento.objetos[id];
  if (que === 'acomodar') {
    acomodarTodas(id);
    return true;
  }
  if (o?.clase === 'sector') {
    if (o.contenido?.t !== 'mesas') return false;
    cambiarSector(id, { contenido: { ...o.contenido, ...(que === 'llenar' ? { automatico: true } : { separacion: documento.reglas.pasilloMesas }) } });
    return true;
  }
  const def = o && CATALOGO.get(o.tipo);
  if (!o || !def) return false;
  const sinElla = { ...documento, orden: documento.orden.filter((otro) => otro !== id) };
  const libre = primerLugarLibre(documento.terreno.contorno, todoOcupado(sinElla), def.huella(o), o, o.giro);
  if (libre) mover([{ id, ...libre }]);
  return libre !== null;
}
