import type { DefPieza } from '../catalogo/contrato';
import { CATALOGO, piezaDeCatalogo } from '../catalogo/indice';
import { ocupadosDe, piezaDeMuestra, seccionesDe } from '../catalogo/ocupados';
import { ENTRADA } from '../dominio/borde';
import { cajaDe, entrarA, estaDentro, type Lugar, lugarEnTerreno } from '../dominio/geometria';
import type { Huella } from '../dominio/huella';
import { primerLugarLibre } from '../dominio/lugarLibre';
import type { Borde, Documento, Punto, Sector } from '../dominio/tipos';
import type { AlmacenVivo, Opciones } from './almacen';

export type TipoSeccion = 'mesas' | 'pie' | 'butacas';

/** Colores para distinguir secciones en el plano. */
export const COLORES_SECCION = {
  violeta: '#8b5cf6', azul: '#3b82f6', turquesa: '#14b8a6', verde: '#4ade80',
  amarillo: '#facc15', naranja: '#fb923c', rosa: '#f472b6', gris: '#9ca3af',
} as const;

/** Lo que trae cada tipo al crearlo. Llenarlas con mesas o butacas es de las tareas 2.2 y 4.1. */
export function contenidoDe(tipo: TipoSeccion): Sector['contenido'] {
  if (tipo === 'pie') return { t: 'pie' };
  if (tipo === 'mesas') {
    return { t: 'mesas', mesa: 'mesa.redonda', patron: 'cuadricula', separacion: 0.6, margen: 0.5, cantidad: 'maxima' };
  }
  return {
    t: 'butacas', asiento: 'butaca', filas: 0, porFila: 0, anchoAsiento: 0.55, fondoFila: 0.9, elevacionFila: 0,
    curva: 0, pasillos: [], numeracion: { filas: 'numeros', desde: 'izquierda' }, excepciones: {},
  };
}

type Cobro = NonNullable<Sector['precio']>['por'];

/** Cómo se puede cobrar cada tipo de sección. Las butacas todavía no se cuentan. */
export function cobrosDe(contenido: Sector['contenido']): readonly Cobro[] {
  if (contenido?.t === 'mesas') return ['mesa', 'persona'];
  return contenido?.t === 'pie' ? ['persona'] : [];
}

/** Cambia el tipo de sección. Un precio que ya no aplica se quita: por mesa no es lo mismo que por persona. */
export function cambiosDeTipo({ precio }: Sector, tipo: TipoSeccion) {
  const contenido = contenidoDe(tipo);
  return { contenido, ...(precio && !cobrosDe(contenido).includes(precio.por) && { precio: undefined }) };
}

const NUEVAS = {
  mesas: { serie: 'VIP', color: COLORES_SECCION.violeta, ancho: 10, fondo: 6 },
  pie: { serie: 'PIE', color: COLORES_SECCION.turquesa, ancho: 8, fondo: 8 },
  butacas: { serie: 'BUT', color: COLORES_SECCION.azul, ancho: 10, fondo: 8 },
} as const;

/** Borde nuevo con una entrada al centro del frente. */
export const bordeNuevo = (tipo: Borde['tipo'], sector: Pick<Sector, 'contorno'>): Borde => {
  const { contorno } = sector;
  const entrada = contorno.t === 'rect'
    ? { lado: 2, en: Math.max(0, (contorno.ancho - ENTRADA.base) / 2), ancho: ENTRADA.base }
    : { lado: 0, en: 0, ancho: ENTRADA.base };
  return { tipo, lados: 'todos', entradas: [entrada] };
};

const centroDe = (contorno: Punto[]): Punto => {
  const c = cajaDe(contorno);
  return { x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2 };
};

/** Piezas y secciones como rectángulos que ocupan lugar, para buscar espacio libre. */
export function todoOcupado(doc: Documento): { huella: Huella; lugar: Lugar }[] {
  return [
    ...ocupadosDe(doc),
    ...seccionesDe(doc).map(({ contorno }) => {
      const c = cajaDe(contorno);
      return {
        huella: { forma: { t: 'rect' as const, ancho: c.maxX - c.minX, fondo: c.maxZ - c.minZ } },
        lugar: { ...centroDe(contorno), giro: 0 },
      };
    }),
  ];
}

/** Sección nueva en el primer espacio libre. `nombre` se completa con su letra: "De pie A". */
export function agregarSeccion(almacen: AlmacenVivo, tipo: TipoSeccion, nombre: string): { id: string; cabe: boolean } {
  const { documento, agregarSector, cambiarSector, cerrarGrupo } = almacen.getState();
  const { serie, color, ancho, fondo } = NUEVAS[tipo];
  const forma = { t: 'rect' as const, ancho, fondo };
  const centro = centroDe(documento.terreno.contorno);
  const libre = primerLugarLibre(documento.terreno.contorno, todoOcupado(documento), { forma }, centro);
  const grupo = { grupo: 'seccion' };
  const id = agregarSector({
    nombre, serie, color, contorno: forma, contenido: contenidoDe(tipo), ...(libre ?? centro),
    ...(tipo === 'pie' && { borde: bordeNuevo('cinta', { contorno: forma }) }),
  }, grupo);
  const letra = almacen.getState().documento.objetos[id]?.codigo.split('-').at(-1) ?? '';
  cambiarSector(id, { nombre: `${nombre} ${letra}` }, grupo);
  cerrarGrupo();
  return { id, cabe: libre !== null };
}

/** Sección que está debajo de un punto del terreno; si hay varias, la que se ve encima. */
export const seccionEn = (doc: Documento, punto: Punto): string | null =>
  seccionesDe(doc).findLast((s) => estaDentro(s.contorno, punto))?.id ?? null;

/** Solo mesas y sillas viven dentro de una sección; un escenario se pone encima y sigue suelto. */
const vaEnSeccion = (def: DefPieza | undefined) => def !== undefined && def.familia !== 'escenarios';

/** Después de arrastrar: cada mesa pasa a la sección donde cayó, o queda suelta. Conserva su lugar. */
export function ubicarEnSecciones(almacen: AlmacenVivo, ids: string[], opciones?: Opciones) {
  for (const id of ids) {
    const { documento, cambiarPadre } = almacen.getState();
    const o = documento.objetos[id];
    if (o?.clase !== 'pieza' || !vaEnSeccion(CATALOGO.get(o.tipo))) continue;
    const padre = seccionEn(documento, lugarEnTerreno(documento.objetos, id));
    if (padre !== o.padre) cambiarPadre([id], padre, opciones);
  }
}

/** Mesas sueltas que están sobre una sección sin ser parte de ella. */
export function sueltasEncima(doc: Documento, seccion: string): string[] {
  const contorno = seccionesDe(doc).find((s) => s.id === seccion)?.contorno ?? [];
  return ocupadosDe(doc).filter(({ id, lugar }) => {
    const o = doc.objetos[id];
    return o?.clase === 'pieza' && o.padre === null && vaEnSeccion(CATALOGO.get(o.tipo)) && estaDentro(contorno, lugar);
  }).map((o) => o.id);
}

/** Agrega una pieza en un punto del terreno, dentro de la sección que haya ahí. */
export function agregarEn(almacen: AlmacenVivo, def: DefPieza, punto: Punto): string {
  const { documento, agregarPieza } = almacen.getState();
  const padre = vaEnSeccion(def) ? seccionEn(documento, punto) : null;
  const donde = padre === null ? punto : entrarA(punto, lugarEnTerreno(documento.objetos, padre));
  return agregarPieza({ ...piezaDeCatalogo(def.tipo), x: donde.x, z: donde.z, padre, ...(padre !== null && { fijada: true }) });
}

/**
 * Pone una pieza nueva en el primer espacio libre, o dentro de la sección a la que se entró.
 * Nunca lo impide: si no hay espacio, queda encimada.
 */
export function agregarDelCatalogo(
  almacen: AlmacenVivo, def: DefPieza, dentro: string | null = null,
): { id: string; cabe: boolean } {
  const { documento } = almacen.getState();
  const huella = def.huella(piezaDeMuestra(def.tipo));
  const seccion = vaEnSeccion(def) ? seccionesDe(documento).find((s) => s.id === dentro) : undefined;
  if (seccion) {
    const suyas = ocupadosDe(documento).filter((o) => o.padre === seccion.id);
    const libre = primerLugarLibre(seccion.contorno, suyas, huella, centroDe(seccion.contorno));
    return { id: agregarEn(almacen, def, libre ?? centroDe(seccion.contorno)), cabe: libre !== null };
  }
  const { contorno } = documento.terreno;
  const centro = centroDe(contorno);
  // Los escenarios van al fondo del terreno; lo demás, lo más al centro posible
  const inicio = def.familia === 'escenarios' ? { ...centro, z: cajaDe(contorno).minZ } : centro;
  const libre = primerLugarLibre(contorno, todoOcupado(documento), huella, inicio);
  return { id: agregarEn(almacen, def, libre ?? centro), cabe: libre !== null };
}
