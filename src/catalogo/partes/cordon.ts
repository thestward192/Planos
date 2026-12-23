import { type BufferGeometry, CylinderGeometry, Group, QuadraticBezierCurve3, SphereGeometry, TubeGeometry } from 'three';
import { malla, unir, V } from '../kit/geometria';
import type { Kit } from '../kit/kit';

const POSTES = 8;

/** Postes de latón con cordón rojo, abierto por el lado contrario al escenario. */
export function cordonVip(kit: Kit, radio: number) {
  const puntos = Array.from({ length: POSTES }, (_, i) => {
    const a = ((i + 0.5) / POSTES) * Math.PI * 2;
    return V(Math.sin(a) * radio, 0, Math.cos(a) * radio);
  });
  const g = new Group();
  const clave = String(radio);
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
