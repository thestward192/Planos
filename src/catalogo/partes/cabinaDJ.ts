import { CylinderGeometry, Group, InstancedMesh, type Material, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { caja, malla } from '../kit/geometria';
import type { Kit } from '../kit/kit';

export function cabinaDJ({ mat }: Kit, pantalla: Material) {
  const g = new Group();
  g.add(
    caja(2.6, 1, 0.8, mat.negro, 0, 0.5, 0, 0.05),
    caja(2.72, 0.06, 0.92, mat.sobre, 0, 1.03, 0, 0.025),
  );
  const frente = new Mesh(new PlaneGeometry(2.4, 0.78), pantalla);
  frente.position.set(0, 0.5, 0.405);
  g.add(frente);
  // Platos
  for (const s of [-1, 1]) {
    g.add(
      caja(0.36, 0.1, 0.42, mat.caja, s * 0.52, 1.11, 0, 0.015),
      malla(new CylinderGeometry(0.13, 0.135, 0.025, 40), mat.acero, s * 0.52, 1.172, 0.05),
      malla(new CylinderGeometry(0.075, 0.075, 0.03, 32), mat.negro, s * 0.52, 1.175, 0.05),
    );
    const visor = new Mesh(
      new PlaneGeometry(0.2, 0.1).rotateX(-1.25),
      new MeshBasicMaterial({ color: '#7fd8d0' }),
    );
    visor.position.set(s * 0.52, 1.19, 0.17);
    visor.rotation.y = Math.PI;
    g.add(visor);
  }
  // Mezcladora con perillas
  g.add(caja(0.36, 0.12, 0.42, mat.caja, 0, 1.12, 0, 0.015));
  const perillas = new InstancedMesh(new CylinderGeometry(0.013, 0.015, 0.03, 10), mat.acero, 20);
  const m = new Matrix4();
  for (let i = 0; i < 20; i++) {
    perillas.setMatrixAt(i, m.makeTranslation(-0.12 + (i % 4) * 0.08, 1.195, -0.16 + Math.floor(i / 4) * 0.06));
  }
  // Computadora
  const tapa = caja(0.34, 0.22, 0.012, mat.acero, 1.02, 1.18, 0.13);
  tapa.rotation.x = 0.25;
  g.add(perillas, caja(0.34, 0.015, 0.24, mat.acero, 1.02, 1.07, 0), tapa);
  return g;
}
