import { CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, Group, type Material, Mesh, MeshBasicMaterial } from 'three';
import { caja, malla } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Luz robótica. Si `cuelga`, va bajo la estructura; si no, sobre la tarima. */
export function cabezaMovil(kit: Kit, color: string, materialHaz: Material, cuelga: boolean) {
  const { negro } = kit.mat;
  const raiz = new Group();
  const s = cuelga ? -1 : 1;
  raiz.add(
    caja(0.3, 0.1, 0.3, negro, 0, s * 0.05, 0, 0.02),
    caja(0.04, 0.3, 0.16, negro, -0.16, s * 0.24, 0),
    caja(0.04, 0.3, 0.16, negro, 0.16, s * 0.24, 0),
  );
  const cabeza = new Group();
  cabeza.position.y = s * 0.32;
  const lente = new Mesh(
    kit.geo('cabeza:lente', () => new CircleGeometry(0.09, 24).rotateX(Math.PI / 2)),
    new MeshBasicMaterial({ color: new Color(color).multiplyScalar(3) }),
  );
  lente.position.y = -0.2;
  const haz = new Mesh(
    kit.geo('cabeza:haz', () => new CylinderGeometry(0.07, 0.95, 15, 28, 1, true).translate(0, -7.5, 0)),
    materialHaz,
  );
  haz.position.y = -0.2;
  haz.renderOrder = 5;
  cabeza.add(malla(kit.geo('cabeza:cuerpo', () => new CapsuleGeometry(0.115, 0.16, 5, 16)), negro), lente, haz);
  raiz.add(cabeza);
  return { raiz, cabeza, haz };
}
