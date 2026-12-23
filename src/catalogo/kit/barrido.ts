import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, ShapeUtils, Vector2 } from 'three';
import type { Camino } from '../../dominio/camino';

/** Corte de una forma: [metros hacia afuera, altura], en sentido contrario a las agujas del reloj. */
export type Perfil = [number, number][];

/** Rectángulo de aristas redondeadas, para usar de corte. */
export function perfilRedondeado(u0: number, u1: number, y0: number, y1: number, radio: number, lados = 4): Perfil {
  const r = Math.min(radio, (u1 - u0) / 2, (y1 - y0) / 2);
  return ([[u1 - r, y0 + r, -1], [u1 - r, y1 - r, 0], [u0 + r, y1 - r, 1], [u0 + r, y0 + r, 2]] as const).flatMap(([u, y, k]) =>
    Array.from({ length: lados + 1 }, (_, i): [number, number] => {
      const a = ((k + i / lados) * Math.PI) / 2;
      return [u + Math.cos(a) * r, y + Math.sin(a) * r];
    }));
}

export const perfilCircular = (radio: number, y: number, lados = 8): Perfil =>
  Array.from({ length: lados }, (_, i) => {
    const a = (i / lados) * Math.PI * 2;
    return [Math.cos(a) * radio, y + Math.sin(a) * radio];
  });

/**
 * Lleva un corte a lo largo de un recorrido. Sirve para sofás, filos y manteles.
 * El corte puede cambiar en cada paso, siempre con la misma cantidad de puntos.
 */
export function barrer(perfil: Perfil | ((paso: number) => Perfil), camino: Camino, cerrado: boolean): BufferGeometry {
  const corte = (i: number) => (typeof perfil === 'function' ? perfil(i) : perfil);
  const n = corte(0).length;
  const posiciones: number[] = [];
  const indices: number[] = [];
  const poner = (i: number) => {
    const p = camino[i];
    if (p) for (const [u, y] of corte(i)) posiciones.push(p.x + p.nx * u, y, p.z + p.nz * u);
  };
  camino.forEach((_, i) => { poner(i); });
  for (let i = 0; i < (cerrado ? camino.length : camino.length - 1); i++) {
    const k = (i + 1) % camino.length;
    for (let j = 0; j < n; j++) {
      const l = (j + 1) % n;
      indices.push(i * n + j, k * n + j, i * n + l, k * n + j, k * n + l, i * n + l);
    }
  }
  if (!cerrado) {
    // Las puntas llevan sus propios vértices para que la arista se vea definida
    for (const [i, alReves] of [[0, false], [camino.length - 1, true]] as const) {
      const base = posiciones.length / 3;
      poner(i);
      for (const cara of ShapeUtils.triangulateShape(corte(i).map(([u, y]) => new Vector2(u, y)), [])) {
        indices.push(...(alReves ? cara.toReversed() : cara).map((v) => base + v));
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(posiciones, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Placa con la forma de un recorrido cerrado, de `y` hacia arriba. */
export function placa(camino: Camino, y: number, grueso: number): BufferGeometry {
  const forma = new Shape(camino.map((p) => new Vector2(p.x, -p.z)));
  return new ExtrudeGeometry(forma, { depth: grueso, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0);
}
