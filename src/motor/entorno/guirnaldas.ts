import { type BufferGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, QuadraticBezierCurve3, SphereGeometry, TubeGeometry, type Vector3 } from 'three';
import { unir, V } from '../../catalogo/kit/geometria';
import type { Caja } from '../../dominio/geometria';

const COLOR = new Color('#ffc27a');

/** Postes con bombillos a los dos lados del público. */
export function crearGuirnaldas({ minX, maxX, maxZ }: Caja) {
  const solidos: BufferGeometry[] = [];
  const bombillos: Vector3[] = [];
  for (const x of [minX + 1.5, maxX - 1.5]) {
    const postes = [18, 10, 2].map((atras) => V(x, 4.6, maxZ - atras));
    postes.forEach((p, i) => {
      solidos.push(new CylinderGeometry(0.045, 0.055, 4.7, 10).translate(p.x, 2.35, p.z));
      const b = postes[i + 1];
      if (!b) return;
      const medio = p.clone().lerp(b, 0.5).setY(3.1);
      const cable = new QuadraticBezierCurve3(p, medio, b);
      solidos.push(new TubeGeometry(cable, 20, 0.012, 5));
      const n = Math.round(p.distanceTo(b) / 0.75);
      for (let k = 1; k < n; k++) bombillos.push(cable.getPoint(k / n));
    });
  }
  const material = new MeshBasicMaterial();
  const luces = new InstancedMesh(new SphereGeometry(0.055, 10, 8), material, bombillos.length);
  const m = new Matrix4();
  bombillos.forEach((p, i) => { luces.setMatrixAt(i, m.makeTranslation(p.x, p.y - 0.08, p.z)); });
  const grupo = new Group();
  grupo.add(new Mesh(unir(solidos), new MeshStandardMaterial({ color: '#1a1c1c', roughness: 0.7 })), luces);
  return {
    grupo,
    ponerNoche: (n: number) => { material.color.copy(COLOR).multiplyScalar(1 + 1.6 * n); },
  };
}
