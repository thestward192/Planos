import { CylinderGeometry, Group, TorusGeometry } from 'three';
import { definirPieza, type DefPieza } from '../contrato';
import { MUESTRAS_TELA } from '../kit/colores';
import { malla, torno, tubo, unir, V } from '../kit/geometria';

const ALTO = 0.76;

const partes: NonNullable<DefPieza['partes']> = (estilo, kit) => [
  {
    geometria: kit.geo('banco:tela', () => torno([[0, ALTO - 0.085], [0.165, ALTO - 0.085], [0.185, ALTO - 0.07], [0.188, ALTO - 0.03], [0.17, ALTO - 0.006], [0.12, ALTO], [0, ALTO]], 40)),
    material: kit.tapizado(estilo.tela ?? 'coral'),
  },
  {
    geometria: kit.geo('banco:metal', () => unir([
      ...([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, z]) => tubo(V(x * 0.1, ALTO - 0.09, z * 0.1), V(x * 0.155, 0, z * 0.155), 0.012)),
      // Aro para apoyar los pies
      new TorusGeometry(0.188, 0.01, 8, 40).rotateX(Math.PI / 2).translate(0, 0.27, 0),
      new CylinderGeometry(0.165, 0.165, 0.018, 32).translate(0, ALTO - 0.093, 0),
    ])),
    material: kit.mat.laton,
  },
];

/** Para mesas altas y barras. */
export default definirPieza({
  tipo: 'asiento.banco',
  familia: 'asientos',
  nombre: 'Banco alto',
  medidas: {},
  estilos: { tela: ['coral', 'esmeralda', 'hueso', 'noche'] },
  muestras: { tela: MUESTRAS_TELA },
  opciones: {},
  altoAsiento: ALTO,
  huella: () => ({ forma: { t: 'circulo', radio: 0.22 } }),
  asientos: () => [{ x: 0, z: 0, giro: 0, altura: 0 }],
  partes,
  construir(p, kit) {
    const raiz = new Group();
    for (const { geometria, material } of partes(p.estilo, kit)) raiz.add(malla(geometria, material));
    return { raiz };
  },
});
