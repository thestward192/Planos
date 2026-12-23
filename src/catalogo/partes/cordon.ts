import { type BufferGeometry, CylinderGeometry, Group, QuadraticBezierCurve3, SphereGeometry, TubeGeometry, type Vector3 } from 'three';
import { malla, unir, V } from '../kit/geometria';
import type { Kit } from '../kit/kit';

const POSTES = 8;

/** Postes de latón con cordón rojo, abierto por el lado contrario al escenario. */
export function cordonVip(kit: Kit, radio: number) {
  const puntos = Array.from({ length: POSTES }, (_, i) => {
    const a = ((i + 0.5) / POSTES) * Math.PI * 2;
    return V(Math.sin(a) * radio, 0, Math.cos(a) * radio);
  });
  return cordonPorPuntos(kit, String(radio), puntos);
}

/** Lo que se aleja la fila de postes de lo que rodea, y lo que ocupa en total. */
const A_POSTES = 0.17;
export const ESPACIO_CORDON = 0.33;
const PASO = 1.5;
const ENTRADA = 1.1;

/** Cordón alrededor de un rectángulo, con poste en cada esquina y la entrada al centro de un lado. */
export function cordonRecto(kit: Kit, ancho: number, fondo: number, entrada: 'atras' | 'adelante') {
  const [x, z] = [ancho / 2 + A_POSTES, fondo / 2 + A_POSTES];
  // Se arma con la entrada en +Z; para tenerla adelante se da media vuelta
  const hueco = Math.min(ENTRADA / 2, x * 0.6);
  const esquinas = [V(hueco, 0, z), V(x, 0, z), V(x, 0, -z), V(-x, 0, -z), V(-x, 0, z), V(-hueco, 0, z)];
  const puntos = esquinas.flatMap((b, i) => {
    const a = esquinas[i - 1];
    if (!a) return [b];
    const n = Math.max(1, Math.round(a.distanceTo(b) / PASO));
    return Array.from({ length: n }, (_, k) => a.clone().lerp(b, (k + 1) / n));
  });
  const g = cordonPorPuntos(kit, `recto:${String(ancho)}:${String(fondo)}`, puntos);
  if (entrada === 'adelante') g.rotation.y = Math.PI;
  return g;
}

function cordonPorPuntos(kit: Kit, clave: string, puntos: Vector3[]) {
  const g = new Group();
  g.add(
    malla(kit.geo(`cordon:postes:${clave}`, () =>
      unir(puntos.flatMap((p): BufferGeometry[] => [
        new CylinderGeometry(0.15, 0.16, 0.025, 28).translate(p.x, 0.013, p.z),
        new CylinderGeometry(0.02, 0.02, 0.92, 14).translate(p.x, 0.47, p.z),
        new SphereGeometry(0.036, 16, 12).translate(p.x, 0.95, p.z),
      ])),
    ), kit.mat.laton),
    malla(kit.geo(`cordon:tela:${clave}`, () =>
      unir(puntos.slice(1).map((b, i) => {
        const a = puntos[i] ?? b;
        const medio = a.clone().lerp(b, 0.5);
        return new TubeGeometry(
          new QuadraticBezierCurve3(V(a.x, 0.87, a.z), V(medio.x, 0.5, medio.z), V(b.x, 0.87, b.z)), 14, 0.017, 8,
        );
      })),
    ), kit.mat.cordon),
  );
  return g;
}
