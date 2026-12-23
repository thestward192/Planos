import { type BufferGeometry, Group, InstancedMesh, type Material, Matrix4, Mesh } from 'three';
import type { Kit } from '../catalogo/kit/kit';

/** Parte de una pieza que comparte geometría y material con otras iguales. */
export interface ParteRepetida {
  geometria: BufferGeometry;
  material: Material;
  daSombra: boolean;
  recibeSombra: boolean;
  /** Respecto a la pieza. */
  matrices: Matrix4[];
}

/** Lo que se dibuja de una pieza: sus partes y dónde está. */
export interface EnLote<T> {
  dueno: T;
  partes: ParteRepetida[];
  raiz: Group;
}

/** Saca de una pieza lo que comparte con otras. En `raiz` queda solo lo propio, como el letrero con su número. */
export function separarRepetidas(raiz: Group, kit: Kit): ParteRepetida[] {
  raiz.updateMatrixWorld(true);
  const partes: ParteRepetida[] = [];
  const fuera: Mesh[] = [];
  raiz.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { geometry, material, castShadow, receiveShadow, matrixWorld } = o as Mesh<BufferGeometry, Material>;
    if (!kit.esCompartido(geometry) || !kit.esCompartido(material)) return;
    const matrices = [matrixWorld.clone()];
    if (o instanceof InstancedMesh) {
      const m = new Matrix4();
      matrices.length = 0;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        matrices.push(matrixWorld.clone().multiply(m));
      }
    }
    if (matrices.length > 0) partes.push({ geometria: geometry, material, daSombra: castShadow, recibeSombra: receiveShadow, matrices });
    fuera.push(o);
  });
  for (const o of fuera) {
    o.removeFromParent();
    if (o instanceof InstancedMesh) o.dispose();
  }
  return partes;
}

/**
 * Dibuja juntas las partes iguales de todas las piezas: cien mesas cuestan casi las mismas llamadas que una.
 */
export function crearLotes<T>(padre: Group) {
  const lotes = new Map<string, { malla: InstancedMesh; duenos: T[] }>();
  const m = new Matrix4();

  function mallaPara(clave: string, parte: ParteRepetida, cuantas: number) {
    const previo = lotes.get(clave);
    if (previo && previo.malla.instanceMatrix.count >= cuantas) return previo;
    if (previo) quitar(clave, previo.malla);
    // De más, para no crearla otra vez con cada mesa nueva
    const malla = new InstancedMesh(parte.geometria, parte.material, Math.ceil(cuantas * 1.5));
    malla.castShadow = parte.daSombra;
    malla.receiveShadow = parte.recibeSombra;
    padre.add(malla);
    const lote = { malla, duenos: [] as T[] };
    lotes.set(clave, lote);
    return lote;
  }

  function quitar(clave: string, malla: InstancedMesh) {
    padre.remove(malla);
    malla.dispose();
    lotes.delete(clave);
  }

  return {
    poner(piezas: EnLote<T>[]) {
      const juntas = new Map<string, { parte: ParteRepetida; de: { pieza: EnLote<T>; matrices: Matrix4[] }[]; total: number }>();
      for (const pieza of piezas) {
        pieza.raiz.updateMatrix();
        for (const parte of pieza.partes) {
          const clave = `${parte.geometria.uuid}:${parte.material.uuid}:${String(parte.daSombra)}:${String(parte.recibeSombra)}`;
          const junta = juntas.get(clave) ?? { parte, de: [], total: 0 };
          junta.de.push({ pieza, matrices: parte.matrices });
          junta.total += parte.matrices.length;
          juntas.set(clave, junta);
        }
      }
      for (const [clave, { malla }] of lotes) if (!juntas.has(clave)) quitar(clave, malla);
      for (const [clave, { parte, de, total }] of juntas) {
        const lote = mallaPara(clave, parte, total);
        lote.duenos = [];
        for (const { pieza, matrices } of de) {
          for (const local of matrices) {
            lote.malla.setMatrixAt(lote.duenos.length, m.multiplyMatrices(pieza.raiz.matrix, local));
            lote.duenos.push(pieza.dueno);
          }
        }
        lote.malla.count = total;
        lote.malla.instanceMatrix.needsUpdate = true;
        // Three la vuelve a calcular cuando la necesita
        lote.malla.boundingSphere = null;
      }
    },
    mallas: () => [...lotes.values()].map((l) => l.malla),
    /** De qué pieza es una de las copias. */
    duenoDe: (malla: unknown, copia: number | undefined): T | undefined =>
      [...lotes.values()].find((l) => l.malla === malla)?.duenos[copia ?? -1],
    liberar() {
      for (const [clave, { malla }] of lotes) quitar(clave, malla);
    },
  };
}
