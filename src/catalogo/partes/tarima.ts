import { BoxGeometry, type BufferGeometry, Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { caja, geoEstructura, malla, unir } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Tarima con paneles, tira LED al frente y gradas al costado derecho. */
export function tarima({ mat }: Kit, W: number, D: number, h: number, colorLed: string) {
  const g = new Group();
  g.add(
    caja(W, 0.14, D, mat.tarima, 0, h - 0.07, 0),
    caja(W - 0.08, h - 0.14, D - 0.08, mat.tela, 0, (h - 0.14) / 2, 0),
  );
  const juntas: BufferGeometry[] = [];
  for (let x = -W / 2 + 2; x < W / 2 - 0.1; x += 2) {
    juntas.push(new BoxGeometry(0.012, 0.004, D).translate(x, h + 0.001, 0));
  }
  for (let z = -D / 2 + 1; z < D / 2 - 0.1; z += 1) {
    juntas.push(new BoxGeometry(W, 0.004, 0.012).translate(0, h + 0.001, z));
  }
  if (juntas.length > 0) g.add(new Mesh(unir(juntas), mat.negro));

  g.add(caja(W + 0.02, 0.05, 0.03, mat.aluminio, 0, h - 0.03, D / 2 + 0.01));
  const tira = new Mesh(
    new BoxGeometry(W - 0.1, 0.025, 0.02),
    new MeshBasicMaterial({ color: new Color(colorLed).multiplyScalar(1.8) }),
  );
  tira.position.set(0, h - 0.115, D / 2 + 0.012);
  g.add(tira);

  const pasos = Math.max(2, Math.ceil(h / 0.2));
  for (let i = 0; i < pasos; i++) {
    const y = h - ((i + 1) * h) / pasos + 0.02;
    g.add(caja(0.28, 0.05, 1.2, mat.aluminio, W / 2 + 0.14 + i * 0.28, y, -D / 2 + 1.6));
  }
  return g;
}

/** Cuatro torres y vigas de aluminio. `arriba` es la altura total desde el piso. */
export function estructura({ mat }: Kit, W: number, D: number, arriba: number) {
  const g = new Group();
  const vigas: BufferGeometry[] = [];
  const viga = (largo: number, x: number, y: number, z: number, eje: 'x' | 'y' | 'z') => {
    const q = geoEstructura(largo);
    if (eje === 'y') q.rotateZ(Math.PI / 2);
    if (eje === 'z') q.rotateY(Math.PI / 2);
    vigas.push(q.translate(x, y, z));
  };
  const tx = W / 2 + 0.4;
  const tz = D / 2 - 0.25;
  for (const x of [-tx, tx]) {
    for (const z of [-tz, tz]) {
      viga(arriba, x, arriba / 2, z, 'y');
      g.add(caja(0.75, 0.05, 0.75, mat.negro, x, 0.025, z));
    }
  }
  viga(W + 4.6, 0, arriba, tz, 'x');
  viga(W + 1.1, 0, arriba, -tz, 'x');
  viga(W + 0.5, 0, arriba, 0, 'x');
  for (const x of [-tx, tx]) viga(D - 0.5, x, arriba, 0, 'z');
  g.add(malla(unir(vigas), mat.aluminio));
  return g;
}
