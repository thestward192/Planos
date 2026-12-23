import { Group } from 'three';
import { caminoEnU, enCamino, largoDeCamino, tramoDe } from '../../dominio/camino';
import type { Asiento } from '../contrato';
import { barrer, perfilRedondeado } from '../kit/barrido';
import { malla, unir } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Medidas de afuera, en metros. `esquina` es el radio de las esquinas del fondo. */
export interface Sofa {
  ancho: number;
  fondo: number;
  profundidad: number;
  esquina: number;
}

/** Espacio de cada persona en el sofá. */
const PUESTO = 0.7;

/** Línea al centro del sofá, con su espalda hacia afuera. */
function centroDe({ ancho, fondo, profundidad: d, esquina }: Sofa) {
  const camino = caminoEnU(ancho - d, fondo - d / 2, Math.max(esquina, d * 0.62) - d / 2)
    .map((p) => ({ ...p, z: p.z - d / 4 }));
  const largo = largoDeCamino(camino);
  const puestos = Math.max(1, Math.floor(largo / PUESTO + 1e-6));
  return { camino, largo, puestos };
}

/** Puestos en uso, repartidos en todo el sofá. */
export function puestosDeSofa(sofa: Sofa, cantidad: number, altura: number): Asiento[] {
  const { camino, largo, puestos } = centroDe(sofa);
  const n = Math.min(cantidad, puestos);
  return Array.from({ length: n }, (_, i) => {
    const cual = Math.floor(((i + 0.5) * puestos) / n);
    const { x, z, nx, nz } = enCamino(camino, ((cual + 0.5) * largo) / puestos);
    return { x, z, giro: ((Math.atan2(nx, nz) * 180) / Math.PI + 360) % 360, altura };
  });
}

/** Sofá en U con un cojín por puesto. Abre hacia -Z. */
export function sofaEnU(kit: Kit, sofa: Sofa, tela: string) {
  const { camino, largo, puestos } = centroDe(sofa);
  const m = sofa.profundidad / 2;
  const clave = `sofa:${Object.values(sofa).join(':')}`;
  const corte = (n: number, desde: number, hasta: number, pasa: number) =>
    tramoDe(camino, n * (largo / puestos) + desde, (n + 1) * (largo / puestos) - hasta).map((p) => ({ ...p, x: p.x + p.nx * pasa, z: p.z + p.nz * pasa }));
  const g = new Group();
  g.add(
    malla(kit.geo(`${clave}:tela`, () => unir([
      barrer(perfilRedondeado(-m + 0.03, m, 0.09, 0.27, 0.03), camino, false),
      barrer(perfilRedondeado(m - 0.16, m, 0.2, 0.78, 0.06), camino, false),
      ...Array.from({ length: puestos }, (_, i) => i).flatMap((i) => [
        barrer(perfilRedondeado(-m, m - 0.17, 0.275, 0.45, 0.055), corte(i, 0.006, 0.006, 0), false),
        barrer(perfilRedondeado(m - 0.29, m - 0.15, 0.44, 0.74, 0.06), corte(i, 0.012, 0.012, 0), false),
      ]),
    ])), kit.tapizado(tela)),
    malla(kit.geo(`${clave}:zocalo`, () => barrer(perfilRedondeado(-m + 0.09, m - 0.05, 0, 0.09, 0.005, 1), camino, false)), kit.mat.laton),
  );
  return g;
}
