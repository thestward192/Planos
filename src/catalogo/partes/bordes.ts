import { type BufferGeometry, BoxGeometry, CylinderGeometry, Group, MeshStandardMaterial, QuadraticBezierCurve3, SphereGeometry, TubeGeometry } from 'three';
import { postesDeBorde } from '../../dominio/borde';
import type { Borde, Forma, Punto } from '../../dominio/tipos';
import { malla, tubo, unir, V } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Metros entre postes; en la valla, largo de cada módulo. */
const CADA: Record<Borde['tipo'], number> = { cinta: 2, cordon: 1.6, valla: 2, baranda: 1.4 };

const pares = (tramos: Punto[][]): [Punto, Punto][] =>
  tramos.flatMap((t) => t.slice(1).map((b, i): [Punto, Punto] => [t[i] ?? b, b]));

/** Donde se juntan dos tramos va un solo poste. */
const sinRepetir = (tramos: Punto[][]): Punto[] =>
  [...new Map(tramos.flat().map((p) => [`${p.x.toFixed(2)}:${p.z.toFixed(2)}`, p])).values()];

/** Tabla delgada y parada entre dos puntos. */
function banda([a, b]: [Punto, Punto], alto: number, y: number): BufferGeometry {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return new BoxGeometry(Math.hypot(dx, dz), alto, 0.012)
    .rotateY(-Math.atan2(dz, dx)).translate((a.x + b.x) / 2, y, (a.z + b.z) / 2);
}

const poste = ({ x, z }: Punto, radio: number, alto: number) =>
  new CylinderGeometry(radio, radio, alto, 12).translate(x, alto / 2, z);

const base = ({ x, z }: Punto, radio: number) =>
  new CylinderGeometry(radio, radio * 1.06, 0.03, 24).translate(x, 0.015, z);

/** Módulo de valla metálica: marco, barrotes y patas. */
function modulo([a, b]: [Punto, Punto]): BufferGeometry[] {
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const en = (k: number, y: number) => V(a.x + (b.x - a.x) * k, y, a.z + (b.z - a.z) * k);
  const [orilla, n] = [Math.min(0.04 / largo, 0.1), Math.max(1, Math.round(largo / 0.16))];
  const [nx, nz] = [((b.z - a.z) / largo) * 0.28, ((a.x - b.x) / largo) * 0.28];
  const pata = (k: number) => {
    const p = en(k, 0.02);
    return tubo(V(p.x - nx, 0.02, p.z - nz), V(p.x + nx, 0.02, p.z + nz), 0.018);
  };
  return [
    tubo(en(orilla, 1.1), en(1 - orilla, 1.1), 0.02),
    tubo(en(orilla, 0.18), en(1 - orilla, 0.18), 0.02),
    tubo(en(orilla, 0.02), en(orilla, 1.1), 0.02),
    tubo(en(1 - orilla, 0.02), en(1 - orilla, 1.1), 0.02),
    ...Array.from({ length: n - 1 }, (_, i) => tubo(en((i + 1) / n, 0.18), en((i + 1) / n, 1.1), 0.007)),
    pata(0.15), pata(0.85),
  ];
}

/** Lo que rodea una sección, con sus entradas abiertas. `color` es el de la cinta. */
export function bordeDeSeccion(kit: Kit, forma: Forma, borde: Borde, color: string): Group {
  const g = new Group();
  const tramos = postesDeBorde(forma, borde, CADA[borde.tipo]);
  const tramosCortos = pares(tramos);
  const postes = sinRepetir(tramos);
  if (postes.length === 0) return g;
  const { mat } = kit;

  if (borde.tipo === 'cinta') {
    const cinta = kit.material(`cinta:${color}`, () => new MeshStandardMaterial({ color, roughness: 0.6 }));
    g.add(
      malla(unir(postes.flatMap((p) => [base(p, 0.16), poste(p, 0.03, 0.98)])), mat.negro),
      malla(unir(tramosCortos.map((t) => banda(t, 0.06, 0.92))), cinta),
    );
  } else if (borde.tipo === 'cordon') {
    g.add(
      malla(unir(postes.flatMap((p): BufferGeometry[] => [
        base(p, 0.15), poste(p, 0.02, 0.93), new SphereGeometry(0.036, 16, 12).translate(p.x, 0.95, p.z),
      ])), mat.laton),
      malla(unir(tramosCortos.map(([a, b]) => new TubeGeometry(
        new QuadraticBezierCurve3(V(a.x, 0.87, a.z), V((a.x + b.x) / 2, 0.5, (a.z + b.z) / 2), V(b.x, 0.87, b.z)), 12, 0.017, 8,
      ))), mat.cordon),
    );
  } else if (borde.tipo === 'valla') {
    g.add(malla(unir(tramosCortos.flatMap(modulo)), mat.aluminio));
  } else {
    g.add(malla(unir([
      ...postes.map((p) => poste(p, 0.022, 1.05)),
      ...tramosCortos.flatMap(([a, b]) => [1.05, 0.7, 0.38].map((y, i) =>
        tubo(V(a.x, y, a.z), V(b.x, y, b.z), i === 0 ? 0.025 : 0.01))),
    ]), mat.acero));
  }
  return g;
}
