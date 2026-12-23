import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, QuadraticBezierCurve3, TubeGeometry } from 'three';
import { unir, V } from '../../catalogo/kit/geometria';
import type { Caja } from '../../dominio/geometria';
import type { Azar } from './azar';

/** x, z, altura y giro, pensadas para un lote de 40 × 30 m. */
const PALMERAS = [
  [-24, -13, 8, 1], [-27, -4, 9.5, 0.4], [-23.5, 6, 7, 2], [24, -14, 9, 3], [26.5, -6, 7.5, 2.5],
  [24, 5, 8.5, 3.4], [-11, -21, 10, 1.2], [13, -22, 9, 2], [29, -17, 11, 3], [-30, -17, 11, 0.5],
] as const;

/** Lleva una posición del lote base a otro tamaño: lo de afuera queda a la misma distancia del borde. */
function adaptar(v: number, base: number, mitad: number) {
  return Math.abs(v) > base ? v + Math.sign(v) * (mitad - base) : (v * mitad) / base;
}

function hoja(centro: { x: number; y: number; z: number }, i: number, giro: number, az: Azar) {
  const a = i * 2.4 + giro;
  const sube = 0.75 - 0.085 * i;
  const largo = 2.5 + az() * 0.7;
  const n = 16;
  const v: number[] = [];
  const indices: number[] = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const r = largo * u;
    const y = centro.y + sube * r - u * u * largo * (0.55 + 0.2 * sube);
    const [px, pz] = [centro.x + Math.cos(a) * r, centro.z + Math.sin(a) * r];
    // Un punto sí y uno no: así el borde queda con flecos
    const w = (0.62 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) + 0.03) * (k % 2 ? 0.35 : 1);
    for (const s of [-1, 1]) v.push(px - Math.sin(a) * w * s, y - 0.32 * w, pz + Math.cos(a) * w * s);
    v.push(px, y, pz);
  }
  for (let k = 0; k < n; k++) {
    const o = k * 3;
    indices.push(o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4);
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(v, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function crearPalmeras({ minX, maxX, minZ, maxZ }: Caja, az: Azar) {
  const troncos: BufferGeometry[] = [];
  const hojas: BufferGeometry[] = [];
  for (const [bx, bz, alto, giro] of PALMERAS) {
    const x = adaptar(bx, 20, (maxX - minX) / 2) + (minX + maxX) / 2;
    const z = adaptar(bz, 15, (maxZ - minZ) / 2) + (minZ + maxZ) / 2;
    const [cx, cz] = [Math.cos(giro), Math.sin(giro)];
    const curva = new QuadraticBezierCurve3(
      V(x, -0.1, z),
      V(x + cx * 0.4, alto * 0.5, z + cz * 0.4),
      V(x + cx * 1.5, alto, z + cz * 1.5),
    );
    troncos.push(new TubeGeometry(curva, 18, 0.15, 9));
    const centro = curva.getPoint(1);
    for (let i = 0; i < 17; i++) hojas.push(hoja(centro, i, giro, az));
  }
  const grupo = new Group();
  grupo.add(
    new Mesh(unir(troncos), new MeshStandardMaterial({ color: '#6d5d4c', roughness: 1 })),
    new Mesh(unir(hojas), new MeshStandardMaterial({ color: '#3f6a3a', roughness: 0.75, side: DoubleSide })),
  );
  for (const o of grupo.children) o.castShadow = true;
  return grupo;
}
