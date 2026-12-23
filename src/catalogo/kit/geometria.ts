import { BoxGeometry, type BufferGeometry, CylinderGeometry, Group, InstancedMesh, LatheGeometry, type Material, Mesh, type Object3D, Quaternion, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Une geometrías en una sola y libera las originales. */
export function unir(partes: BufferGeometry[]): BufferGeometry {
  const unida = mergeGeometries(partes);
  for (const p of partes) p.dispose();
  return unida;
}

/** Malla que da y recibe sombra. */
export function malla<M extends Material>(g: BufferGeometry, m: M, x = 0, y = 0, z = 0) {
  const o = new Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** Caja centrada; `r` redondea las aristas. */
export function caja(w: number, h: number, d: number, m: Material, x: number, y: number, z: number, r = 0) {
  return malla(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new BoxGeometry(w, h, d), m, x, y, z);
}

export function tubo(a: Vector3, b: Vector3, r: number) {
  const g = new CylinderGeometry(r, r, a.distanceTo(b), 6, 1);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Figura de revolución a partir de su perfil [radio, altura]. */
export const torno = (perfil: [number, number][], lados = 32) =>
  new LatheGeometry(perfil.map(([r, y]) => new Vector2(r, y)), lados);

/** Estructura metálica cuadrada a lo largo del eje X. */
export function geoEstructura(largo: number, lado = 0.34) {
  const partes: BufferGeometry[] = [];
  const m = lado / 2;
  const esquinas: [number, number][] = [[-m, -m], [-m, m], [m, m], [m, -m]];
  const n = Math.max(2, Math.round(largo / 0.5));
  const paso = largo / n;
  esquinas.forEach(([y, z], i) => {
    partes.push(tubo(V(-largo / 2, y, z), V(largo / 2, y, z), 0.026));
    const [y2, z2] = esquinas[(i + 1) % 4] ?? [y, z];
    for (let k = 0; k < n; k++) {
      const x = -largo / 2 + k * paso;
      const impar = k % 2 === 1;
      partes.push(
        tubo(V(x, impar ? y2 : y, impar ? z2 : z), V(x + paso, impar ? y : y2, impar ? z : z2), 0.012),
      );
    }
  });
  return unir(partes);
}

/**
 * Junta en una sola malla todo lo fijo que comparte material, para dibujar menos veces.
 * Solo sirve para partes que no se mueven y con geometría propia (la original se libera).
 */
export function fundir(fijo: Object3D): Group {
  fijo.updateMatrixWorld(true);
  const porMaterial = new Map<string, { material: Material; sombra: boolean; partes: BufferGeometry[] }>();
  const resultado = new Group();
  const enteros: Mesh[] = [];
  fijo.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const { geometry, material, castShadow, matrixWorld } = o as Mesh<BufferGeometry, Material>;
    if (o instanceof InstancedMesh) {
      enteros.push(o);
      return;
    }
    const clave = `${material.uuid}:${String(castShadow)}`;
    const lote = porMaterial.get(clave) ?? { material, sombra: castShadow, partes: [] };
    const suelta = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    lote.partes.push(suelta.applyMatrix4(matrixWorld));
    geometry.dispose();
    porMaterial.set(clave, lote);
  });
  for (const o of enteros) {
    const { matrixWorld } = o;
    o.removeFromParent();
    matrixWorld.decompose(o.position, o.quaternion, o.scale);
    resultado.add(o);
  }
  for (const { material, sombra, partes } of porMaterial.values()) {
    const m = new Mesh(unir(partes), material);
    m.castShadow = m.receiveShadow = sombra;
    resultado.add(m);
  }
  return resultado;
}
