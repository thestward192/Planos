import { type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, MathUtils, Shape, SphereGeometry } from 'three';
import { definirPieza, type DefPieza } from '../contrato';
import { MUESTRAS_TELA } from '../kit/colores';
import { malla, tubo, unir, V } from '../kit/geometria';

function geoTela() {
  const s = new Shape();
  const a0 = -Math.PI / 2 - 1.75;
  const a1 = -Math.PI / 2 + 1.75;
  s.absarc(0, 0, 0.295, a0, a1, false);
  s.absarc(0, 0, 0.235, a1, a0, true);
  const respaldo = new ExtrudeGeometry(s, {
    depth: 0.34, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 28,
  }).rotateX(-Math.PI / 2);
  // El respaldo baja hacia los brazos y se abre un poco
  const p = respaldo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = Math.max(0, y) / 0.34;
    p.setXYZ(
      i,
      p.getX(i) * (1 + 0.06 * k),
      0.42 + y * (0.62 + 0.5 * MathUtils.smoothstep(z, -0.12, 0.24)),
      z * (1 + 0.1 * k),
    );
  }
  respaldo.computeVertexNormals();
  const asiento = new CylinderGeometry(0.235, 0.235, 0.1, 40).translate(0, 0.46, 0);
  const cojin = new SphereGeometry(0.235, 32, 12, 0, 7, 0, Math.PI / 2).scale(1, 0.16, 1).translate(0, 0.51, 0);
  return unir([respaldo, asiento, cojin].map((g): BufferGeometry => (g.index ? g.toNonIndexed() : g)));
}

function geoMetal() {
  const patas: BufferGeometry[] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, z]) =>
    tubo(V(x * 0.15, 0.42, z * 0.15), V(x * 0.23, 0, z * 0.23), 0.012),
  );
  patas.push(new CylinderGeometry(0.24, 0.24, 0.02, 32).translate(0, 0.41, 0));
  return unir(patas);
}

const partes: NonNullable<DefPieza['partes']> = (estilo, kit) => [
  { geometria: kit.geo('sillon:tela', geoTela), material: kit.tapizado(estilo.tela ?? 'coral') },
  { geometria: kit.geo('sillon:metal', geoMetal), material: kit.mat.laton },
];

/** El respaldo queda hacia +Z: al rodear una mesa, la persona mira al centro. */
export default definirPieza({
  tipo: 'asiento.sillon',
  familia: 'asientos',
  nombre: 'Sillón bajo',
  medidas: {},
  estilos: { tela: ['coral', 'esmeralda', 'hueso', 'noche'] },
  muestras: { tela: MUESTRAS_TELA },
  opciones: {},
  altoAsiento: 0.5,
  huella: () => ({ forma: { t: 'circulo', radio: 0.32 } }),
  asientos: () => [{ x: 0, z: 0, giro: 0, altura: 0 }],
  partes,
  construir(p, kit) {
    const raiz = new Group();
    for (const { geometria, material } of partes(p.estilo, kit)) raiz.add(malla(geometria, material));
    return { raiz };
  },
});
