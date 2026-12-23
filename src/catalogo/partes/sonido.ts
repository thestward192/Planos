import { Group } from 'three';
import { caja } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Columna colgante de parlantes que se curva hacia abajo. */
function arregloParlantes({ mat }: Kit, cantidad: number) {
  const g = new Group();
  let y = 0;
  let z = 0;
  let a = -0.02;
  for (let i = 0; i < cantidad; i++) {
    const b = new Group();
    b.add(caja(0.98, 0.3, 0.5, mat.caja, 0, 0, 0, 0.02), caja(0.9, 0.25, 0.02, mat.rejilla, 0, 0, 0.252));
    b.position.set(0, y, z);
    b.rotation.x = a;
    g.add(b);
    a += 0.012 + i * 0.012;
    y -= 0.315 * Math.cos(a);
    z -= 0.315 * Math.sin(a);
  }
  return g;
}

interface MedidasSonido {
  ancho: number;
  fondo: number;
  alto: number;
  torre: number;
}

/** Arreglos colgantes, subgraves al frente y monitores sobre la tarima. */
export function sonido(kit: Kit, { ancho: W, fondo: D, alto: h, torre }: MedidasSonido) {
  const { mat } = kit;
  const g = new Group();
  const arriba = h + torre;
  const tz = D / 2 - 0.25;
  const n = Math.min(9, Math.max(5, Math.round(torre * 1.05)));
  for (const s of [-1, 1]) {
    const arreglo = arregloParlantes(kit, n);
    arreglo.position.set(s * (W / 2 + 1.55), arriba - 0.75, tz + 0.1);
    arreglo.rotation.y = -s * 0.12;
    g.add(arreglo, caja(0.5, 0.3, 0.3, mat.negro, s * (W / 2 + 1.55), arriba - 0.4, tz + 0.05));
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 2; k++) {
        const x = s * (W / 2 - 0.7 - i * 1.1);
        const y = 0.29 + k * 0.58;
        g.add(
          caja(1.05, 0.56, 0.78, mat.caja, x, y, D / 2 + 0.55, 0.02),
          caja(0.97, 0.48, 0.02, mat.rejilla, x, y, D / 2 + 0.945),
        );
      }
    }
    const monitor = caja(0.62, 0.34, 0.42, mat.caja, s * 2.1, h + 0.17, D / 2 - 0.7, 0.03);
    monitor.rotation.x = -0.5;
    g.add(monitor);
  }
  return g;
}
