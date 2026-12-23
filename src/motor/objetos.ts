import { Group, InstancedMesh, type Intersection, Matrix4, Quaternion, Vector3 } from 'three';
import type { DefPieza, Grupo } from '../catalogo/contrato';
import { CATALOGO } from '../catalogo/indice';
import type { Kit } from '../catalogo/kit/kit';
import { aSuPadre, type Caja, cajaDe, estaDentro, type Lugar, lugarEnTerreno } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import type { Documento, Pieza, Punto, Sector } from '../dominio/tipos';
import { crearLotes, type ParteRepetida, separarRepetidas } from './lotes';
import { crearSecciones, type SeccionMontada } from './secciones';

export interface Montado {
  pieza: Pieza;
  def: DefPieza;
  grupo: Grupo;
  /** Posición y giro en el terreno, sumando sectores. */
  lugar: Lugar;
  /** Altura del piso: la de la sección que la contiene. */
  piso: number;
  /** Lo que se dibuja junto con las piezas iguales. Vacío si la pieza se mueve o tiene luces. */
  partes: ParteRepetida[];
}

type Construida = Pick<Montado, 'grupo' | 'partes'>;

/** Lo que se puede arrastrar y con lo que se alinea: una pieza o una sección. */
export interface Movil {
  id: string;
  familia: DefPieza['familia'] | 'seccion';
  padre: string | null;
  bloqueado: boolean;
  lugar: Lugar;
  caja: Caja;
}

/** Desde más lejos, el número del letrero ya no se lee: solo se dibujan los más cercanos. */
const LETREROS = 16;
const Y = new Vector3(0, 1, 0);
const UNO = new Vector3(1, 1, 1);
const aRadianes = (grados: number) => (grados * Math.PI) / 180;

/** Lo que obliga a rehacer la geometría. Todo lo demás solo la cambia de lugar. */
const mismaForma = (a: Pieza, b: Pieza) =>
  a.tipo === b.tipo &&
  a.codigo === b.codigo &&
  a.medidas === b.medidas &&
  a.estilo === b.estilo &&
  a.opciones === b.opciones &&
  a.asientos === b.asientos;

/** Sillas de una pieza, repetidas por instancias. */
function ponerSillas(raiz: Group, pieza: Pieza, def: DefPieza, kit: Kit) {
  const silla = CATALOGO.get(pieza.asientos?.tipo ?? '');
  const puestos = def.asientos?.(pieza) ?? [];
  if (!silla?.partes || def.familia === 'asientos' || puestos.length === 0) return;
  const m = new Matrix4();
  const q = new Quaternion();
  for (const { geometria, material } of silla.partes(pieza.estilo, kit)) {
    const copias = new InstancedMesh(geometria, material, puestos.length);
    puestos.forEach((p, i) => {
      q.setFromAxisAngle(Y, aRadianes(p.giro));
      copias.setMatrixAt(i, m.compose(new Vector3(p.x, p.altura, p.z), q, UNO));
    });
    copias.castShadow = copias.receiveShadow = true;
    raiz.add(copias);
  }
}

/** Mantiene la escena igual al documento, rehaciendo solo lo que cambió. */
export function crearObjetos(kit: Kit) {
  const raiz = new Group();
  let montados = new Map<string, Montado>();
  let construidas = 0;
  /** Pieza que se está trayendo del catálogo. Se ve, pero no es del documento. */
  let muestra: Montado | null = null;

  const secciones = crearSecciones(raiz, kit);
  /** Los del documento que se está mostrando. */
  let guardados: Documento['objetos'] = {};

  const lotes = crearLotes<Montado>(raiz);
  let lotesViejos = true;

  function quitar({ grupo }: Construida) {
    lotesViejos = true;
    raiz.remove(grupo.raiz);
    kit.liberarPieza(grupo.raiz);
  }

  function construir(pieza: Pieza, def: DefPieza): Construida {
    const grupo = def.construir(pieza, kit);
    ponerSillas(grupo.raiz, pieza, def, kit);
    const partes = grupo.animar || grupo.iluminacion ? [] : separarRepetidas(grupo.raiz, kit);
    raiz.add(grupo.raiz);
    construidas += 1;
    return { grupo, partes };
  }

  const pisoDe = (padre: string | null) => (padre === null ? 0 : secciones.buscar(padre)?.sector.elevacion ?? 0);

  function colocar({ grupo, piso }: Montado, lugar: Lugar) {
    grupo.raiz.position.set(lugar.x, piso, lugar.z);
    grupo.raiz.rotation.y = aRadianes(lugar.giro);
    lotesViejos = true;
  }

  const lista = () => [...montados.values()].filter((m) => !m.pieza.oculto);
  const movilDePieza = ({ pieza, def, lugar }: Montado): Movil => ({
    id: pieza.id, familia: def.familia, padre: pieza.padre, bloqueado: pieza.bloqueado, lugar,
    caja: cajaDe(bordeDeHuella(def.huella(pieza), lugar)),
  });
  const movilDeSeccion = ({ sector, lugar, contorno }: SeccionMontada): Movil => ({
    id: sector.id, familia: 'seccion', padre: sector.padre, bloqueado: sector.bloqueado, lugar, caja: cajaDe(contorno),
  });

  /** Mueve la sección y todo lo que tiene adentro. */
  function moverSeccion({ sector }: SeccionMontada, lugar: Lugar) {
    secciones.poner(sector, lugar);
    const objetos = { ...guardados, [sector.id]: { ...sector, ...aSuPadre(guardados, sector.id, lugar), giro: lugar.giro } };
    for (const m of montados.values()) {
      if (m.pieza.padre !== sector.id) continue;
      m.lugar = lugarEnTerreno(objetos, m.pieza.id);
      colocar(m, m.lugar);
    }
  }

  return {
    raiz,
    /** En el orden del documento, sin lo oculto. */
    lista,
    secciones: secciones.lista,
    buscarSeccion: secciones.buscar,
    /** Sección debajo de un punto del terreno; si hay varias, la que se ve encima. */
    seccionEn: (p: Punto) => secciones.lista().findLast((s) => estaDentro(s.contorno, p)),
    moviles: () => [...secciones.lista().map(movilDeSeccion), ...lista().map(movilDePieza)],
    movil(id: string): Movil | undefined {
      const pieza = montados.get(id);
      if (pieza) return movilDePieza(pieza);
      const seccion = secciones.buscar(id);
      return seccion && movilDeSeccion(seccion);
    },
    /** Cambia el dibujo de una sección sin tocar el documento. `sincronizar` lo deshace. */
    ponerSeccion: (sector: Sector, lugar: Lugar) => { secciones.poner(sector, lugar); },
    /** Antes de cada cuadro. `plano` va de 0 (3D) a 1. */
    actualizar(plano: number, camara: Vector3) {
      secciones.actualizar(plano);
      const conLetrero = lista().filter((m) => m.partes.length > 0);
      if (lotesViejos) {
        lotesViejos = false;
        const todas = muestra && muestra.partes.length > 0 ? [...conLetrero, muestra] : conLetrero;
        lotes.poner(todas.map((m) => ({ dueno: m, partes: m.partes, raiz: m.grupo.raiz })));
      }
      if (conLetrero.length <= LETREROS) return;
      const lejos = (m: Montado) => m.grupo.raiz.position.distanceToSquared(camara);
      conLetrero.sort((a, b) => lejos(a) - lejos(b)).forEach((m, i) => { m.grupo.raiz.visible = i < LETREROS; });
    },
    /** Mallas de todas las piezas iguales, para saber cuál se toca. */
    mallasRepetidas: lotes.mallas,
    piezaDe: ({ object, instanceId }: Intersection) => lotes.duenoDe(object, instanceId),
    buscar: (id: string) => montados.get(id),
    /** Cuántas veces se construyó geometría. Sirve para comprobar que mover no reconstruye. */
    construidas: () => construidas,

    sincronizar(doc: Documento) {
      guardados = doc.objetos;
      secciones.sincronizar(doc.orden.flatMap((id) => {
        const sector = doc.objetos[id];
        return sector?.clase === 'sector' ? [{ sector, lugar: lugarEnTerreno(doc.objetos, id) }] : [];
      }));
      const nuevos = new Map<string, Montado>();
      for (const id of doc.orden) {
        const pieza = doc.objetos[id];
        if (pieza?.clase !== 'pieza') continue;
        const def = CATALOGO.get(pieza.tipo);
        if (!def) continue;
        const previo = montados.get(id);
        const sirve = previo && mismaForma(previo.pieza, pieza);
        if (previo && !sirve) quitar(previo);
        const { grupo, partes } = sirve ? previo : construir(pieza, def);
        const lugar = lugarEnTerreno(doc.objetos, id);
        const montado = { pieza, def, grupo, lugar, piso: pisoDe(pieza.padre), partes };
        colocar(montado, lugar);
        grupo.raiz.visible = !pieza.oculto;
        nuevos.set(id, montado);
      }
      for (const [id, previo] of montados) if (!nuevos.has(id)) quitar(previo);
      montados = nuevos;
    },
    /** Mueve en la escena sin tocar el documento, mientras se arrastra. `sincronizar` lo deshace. */
    ponerLugares(lugares: { id: string; lugar: Lugar }[]) {
      for (const { id, lugar } of lugares) {
        const seccion = secciones.buscar(id);
        if (seccion) moverSeccion(seccion, lugar);
        const montado = muestra?.pieza.id === id ? muestra : montados.get(id);
        if (!montado) continue;
        montado.lugar = lugar;
        colocar(montado, lugar);
      }
    },
    /** Rehace una pieza con otros datos sin tocar el documento, mientras se estira. `sincronizar` lo deshace. */
    ponerPieza(pieza: Pieza, lugar: Lugar) {
      const previo = montados.get(pieza.id);
      if (!previo) return;
      quitar(previo);
      const montado = { pieza, def: previo.def, ...construir(pieza, previo.def), lugar, piso: previo.piso };
      colocar(montado, lugar);
      montados.set(pieza.id, montado);
    },
    muestra: () => muestra,
    movilDeMuestra: () => muestra && movilDePieza(muestra),
    ponerMuestra(pieza: Pieza | null): Montado | null {
      if (muestra) quitar(muestra);
      const def = pieza && CATALOGO.get(pieza.tipo);
      muestra = def ? { pieza, def, ...construir(pieza, def), lugar: { x: 0, z: 0, giro: 0 }, piso: 0 } : null;
      return muestra;
    },
    liberar() {
      if (muestra) quitar(muestra);
      montados.forEach(quitar);
      montados.clear();
      secciones.liberar();
      lotes.liberar();
    },
  };
}

export type Objetos = ReturnType<typeof crearObjetos>;

/** Punto propio de una pieza, llevado al terreno. */
export const alTerreno = (punto: Vector3, { x, z, giro }: Lugar) =>
  punto.clone().applyAxisAngle(Y, aRadianes(giro)).add(new Vector3(x, 0, z));
