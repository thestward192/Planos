import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import type { DefPieza, Grupo } from '../catalogo/contrato';
import { CATALOGO } from '../catalogo/indice';
import type { Kit } from '../catalogo/kit/kit';
import { type Lugar, lugarEnTerreno } from '../dominio/geometria';
import type { Documento, Pieza } from '../dominio/tipos';

export interface Montado {
  pieza: Pieza;
  def: DefPieza;
  grupo: Grupo;
  /** Posición y giro en el terreno, sumando sectores. */
  lugar: Lugar;
}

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

  function quitar({ grupo }: Montado) {
    raiz.remove(grupo.raiz);
    kit.liberarPieza(grupo.raiz);
  }

  function construir(pieza: Pieza, def: DefPieza): Grupo {
    const grupo = def.construir(pieza, kit);
    ponerSillas(grupo.raiz, pieza, def, kit);
    raiz.add(grupo.raiz);
    construidas += 1;
    return grupo;
  }

  function colocar({ grupo }: Montado, lugar: Lugar) {
    grupo.raiz.position.set(lugar.x, 0, lugar.z);
    grupo.raiz.rotation.y = aRadianes(lugar.giro);
  }

  return {
    raiz,
    /** En el orden del documento, sin lo oculto. */
    lista: () => [...montados.values()].filter((m) => !m.pieza.oculto),
    buscar: (id: string) => montados.get(id),
    /** Cuántas veces se construyó geometría. Sirve para comprobar que mover no reconstruye. */
    construidas: () => construidas,

    sincronizar(doc: Documento) {
      const nuevos = new Map<string, Montado>();
      for (const id of doc.orden) {
        const pieza = doc.objetos[id];
        if (pieza?.clase !== 'pieza') continue;
        const def = CATALOGO.get(pieza.tipo);
        if (!def) continue;
        const previo = montados.get(id);
        const sirve = previo && mismaForma(previo.pieza, pieza);
        if (previo && !sirve) quitar(previo);
        const grupo = sirve ? previo.grupo : construir(pieza, def);
        const lugar = lugarEnTerreno(doc.objetos, id);
        const montado = { pieza, def, grupo, lugar };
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
      const montado = { pieza, def: previo.def, grupo: construir(pieza, previo.def), lugar };
      colocar(montado, lugar);
      montados.set(pieza.id, montado);
    },
    muestra: () => muestra,
    ponerMuestra(pieza: Pieza | null): Montado | null {
      if (muestra) quitar(muestra);
      const def = pieza && CATALOGO.get(pieza.tipo);
      muestra = def ? { pieza, def, grupo: construir(pieza, def), lugar: { x: 0, z: 0, giro: 0 } } : null;
      return muestra;
    },
    liberar() {
      if (muestra) quitar(muestra);
      montados.forEach(quitar);
      montados.clear();
    },
  };
}

export type Objetos = ReturnType<typeof crearObjetos>;

/** Punto propio de una pieza, llevado al terreno. */
export const alTerreno = (punto: Vector3, { x, z, giro }: Lugar) =>
  punto.clone().applyAxisAngle(Y, aRadianes(giro)).add(new Vector3(x, 0, z));
