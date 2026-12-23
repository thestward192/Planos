import { CATALOGO } from '../catalogo/indice';
import { ocupadosDe, seccionesDe } from '../catalogo/ocupados';
import { agruparPor } from '../dominio/agrupar';
import { largoDe, postesDeBorde } from '../dominio/borde';
import { areaLibre, personasDePie } from '../dominio/calculos/area';
import { bordeDeHuella } from '../dominio/huella';
import { recordar } from '../dominio/memoria';
import { escribirNumero, redondear } from '../dominio/numeros';
import type { Documento, Pieza, Sector } from '../dominio/tipos';
import { textoDeCampo } from '../textos/campos';
import { textos } from '../textos/es';

export interface Aforo {
  mesas: number;
  sillas: number;
  dePie: number;
  ingreso: number;
}

export interface FilaDeSeccion extends Aforo {
  sector: Sector;
  /** Metros cuadrados libres. Solo en secciones de pie. */
  area?: number;
}

export interface Material {
  nombre: string;
  /** Ya con su unidad si son metros. */
  cantidad: string;
}

const sumar = (partes: Aforo[]): Aforo => ({
  mesas: partes.reduce((n, p) => n + p.mesas, 0),
  sillas: partes.reduce((n, p) => n + p.sillas, 0),
  dePie: partes.reduce((n, p) => n + p.dePie, 0),
  ingreso: partes.reduce((n, p) => n + p.ingreso, 0),
});

const visibles = ({ objetos, orden }: Documento) => orden.flatMap((id) => {
  const o = objetos[id];
  return o && !o.oculto ? [o] : [];
});

const sillasDe = (p: Pieza) => CATALOGO.get(p.tipo)?.asientos?.(p).length ?? 0;

const contar = (piezas: Pieza[]) => ({
  mesas: piezas.filter((p) => CATALOGO.get(p.tipo)?.familia === 'mesas').length,
  sillas: piezas.reduce((n, p) => n + sillasDe(p), 0),
});

function ingresoDe({ precio }: Sector, { mesas, sillas, dePie }: Omit<Aforo, 'ingreso'>): number {
  if (!precio) return 0;
  return precio.monto * { mesa: mesas, puesto: sillas, persona: sillas + dePie }[precio.por];
}

function filas(doc: Documento): FilaDeSeccion[] {
  const { objetos, terreno, reglas } = doc;
  const dentro = agruparPor(visibles(doc).filter((o) => o.clase === 'pieza'), (p) => p.padre);
  const piezas = ocupadosDe(doc).map((o) => bordeDeHuella(o.huella, o.lugar));
  const secciones = seccionesDe(doc).flatMap(({ id, contorno }) => {
    const sector = objetos[id];
    return sector?.clase === 'sector' ? [{ sector, contorno }] : [];
  });
  const esDePie = (s: Sector) => s.contenido?.t === 'pie';
  // El espacio que comparten dos zonas de pie es de la primera: nadie se cuenta dos veces
  const tomadas = secciones.filter((s) => !esDePie(s.sector)).map((s) => s.contorno);
  return secciones.map(({ sector, contorno }) => {
    const cuenta = { ...contar(dentro.get(sector.id) ?? []), dePie: 0 };
    if (!esDePie(sector)) return { sector, ...cuenta, ingreso: ingresoDe(sector, cuenta) };
    const area = areaLibre(contorno, [...piezas, ...tomadas], terreno.contorno);
    tomadas.push(contorno);
    cuenta.dePie = personasDePie(area, reglas.personasPorM2);
    return { sector, area, ...cuenta, ingreso: ingresoDe(sector, cuenta) };
  });
}

/** Lo que hay que conseguir: piezas iguales juntas, sillas por color y metros de cinta o valla. */
function materiales(doc: Documento): Material[] {
  const piezas = new Map<string, number>();
  const metros = new Map<string, number>();
  const sumarA = (mapa: Map<string, number>, nombre: string, n: number) => {
    if (n > 0) mapa.set(nombre, (mapa.get(nombre) ?? 0) + n);
  };
  const extras: [string, number][] = [];
  for (const o of visibles(doc)) {
    if (o.clase === 'sector') {
      if (!o.borde) continue;
      const largo = postesDeBorde(o.contorno, o.borde, 0.5).reduce((n, tramo) => n + largoDe(tramo), 0);
      sumarA(metros, textos.seccion.bordes[o.borde.tipo], largo);
      continue;
    }
    const def = CATALOGO.get(o.tipo);
    if (!def) continue;
    const { diametro, ancho, fondo } = o.medidas;
    const tamano = diametro !== undefined ? ` de ${escribirNumero(diametro)} m`
      : ancho !== undefined && fondo !== undefined ? ` de ${escribirNumero(ancho)} × ${escribirNumero(fondo)} m` : '';
    sumarA(piezas, `${def.nombre}${tamano}`, 1);
    const silla = o.asientos && CATALOGO.get(o.asientos.tipo);
    if (silla) {
      const tela = o.estilo.tela ? ` ${textoDeCampo('valores', o.estilo.tela).toLowerCase()}` : '';
      extras.push([`${silla.nombre}${tela}`, sillasDe(o)]);
    }
    for (const [opcion, activa] of Object.entries(o.opciones)) {
      if (!activa || !(opcion in def.opciones)) continue;
      const nombre = textoDeCampo('opciones', opcion);
      extras.push([/mesa$/.test(nombre) ? nombre : `${nombre} por mesa`, 1]);
    }
  }
  for (const [nombre, n] of extras) sumarA(piezas, nombre, n);
  return [
    ...[...piezas].map(([nombre, n]) => ({ nombre, cantidad: escribirNumero(n, 0) })),
    ...[...metros].map(([nombre, n]) => ({ nombre, cantidad: textos.resumen.metros(escribirNumero(redondear(n, 1))) })),
  ];
}

/** Aforo, ingreso y materiales de lo que está a la vista. Se calcula una vez por cada cambio. */
export const resumenDe = recordar((doc: Documento) => {
  const secciones = filas(doc);
  const enSeccion = new Set(secciones.map((s) => s.sector.id));
  const piezas = visibles(doc).filter((o) => o.clase === 'pieza' && (o.padre === null || !enSeccion.has(o.padre))) as Pieza[];
  const sueltas: Aforo = { ...contar(piezas), dePie: 0, ingreso: 0 };
  return { secciones, sueltas, total: sumar([...secciones, sueltas]), materiales: materiales(doc) };
});
