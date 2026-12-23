import { CapsuleGeometry, CylinderGeometry, Group, type Material, SphereGeometry, TorusGeometry } from 'three';
import { malla } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** DJ con audífonos, de pie, mirando a +Z. */
export function persona({ mat }: Kit) {
  const g = new Group();
  const capsula = (r: number, largo: number, m: Material, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const o = malla(new CapsuleGeometry(r, largo, 6, 14), m, x, y, z);
    o.rotation.set(rx, 0, rz);
    g.add(o);
    return o;
  };
  capsula(0.075, 0.7, mat.figura, -0.1, 0.43, 0);
  capsula(0.075, 0.7, mat.figura, 0.1, 0.43, 0);
  const torso = capsula(0.155, 0.36, mat.figura, 0, 1.13, 0);
  torso.scale.set(1.12, 1, 0.68);
  capsula(0.05, 0.08, mat.piel, 0, 1.48, 0.01);
  const cabeza = malla(new SphereGeometry(0.105, 24, 18), mat.piel, 0, 1.63, 0.02);
  cabeza.scale.set(0.88, 1.15, 1);
  const pelo = malla(new SphereGeometry(0.112, 24, 14, 0, 7, 0, 1.55), mat.negro, 0, 1.655, 0);
  pelo.scale.set(0.9, 1.1, 1.02);
  g.add(cabeza, pelo, malla(new TorusGeometry(0.115, 0.014, 8, 24, Math.PI), mat.acero, 0, 1.65, 0.01));
  for (const s of [-1, 1]) {
    capsula(0.047, 0.24, mat.figura, s * 0.23, 1.2, 0.05, -0.35, s * 0.22);
    capsula(0.04, 0.24, mat.piel, s * 0.24, 1.03, 0.23, -1.25, -s * 0.15);
    g.add(malla(new CylinderGeometry(0.045, 0.045, 0.04, 16).rotateZ(Math.PI / 2), mat.negro, s * 0.105, 1.63, 0.02));
  }
  return g;
}
