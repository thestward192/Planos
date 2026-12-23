import { entrarA, salirDePadre, type Lugar } from './geometria';
import type { Forma, Punto } from './tipos';

/** Espacio que ocupa una pieza en el piso. `dz` corre el centro hacia el frente de la pieza. */
export interface Huella {
  forma: Extract<Forma, { t: 'rect' | 'circulo' }>;
  dz?: number;
}

/** Borde de la huella en el terreno. `extra` la agranda, en metros. */
export function bordeDeHuella({ forma, dz = 0 }: Huella, lugar: Lugar, extra = 0): Punto[] {
  let puntos: Punto[];
  if (forma.t === 'rect') {
    const x = forma.ancho / 2 + extra;
    const z = forma.fondo / 2 + extra;
    puntos = [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }];
  } else {
    const r = forma.radio + extra;
    puntos = Array.from({ length: 64 }, (_, i) => {
      const a = (i / 32) * Math.PI;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r };
    });
  }
  return puntos.map((p) => {
    const { x, z } = salirDePadre({ x: p.x, z: p.z + dz, giro: 0 }, lugar);
    return { x, z };
  });
}

/** Si el punto está dentro de la huella, lo devuelve empujado al borde más cercano. */
export function sacarDeHuella(punto: Punto, { forma, dz = 0 }: Huella, lugar: Lugar): Punto {
  const p = entrarA(punto, lugar);
  p.z -= dz;
  if (forma.t === 'circulo') {
    const d = Math.hypot(p.x, p.z) || 0.01;
    if (d >= forma.radio) return punto;
    p.x *= forma.radio / d;
    p.z *= forma.radio / d;
  } else {
    const faltaX = forma.ancho / 2 - Math.abs(p.x);
    const faltaZ = forma.fondo / 2 - Math.abs(p.z);
    if (faltaX <= 0 || faltaZ <= 0) return punto;
    if (faltaX < faltaZ) p.x = (Math.sign(p.x || 1) * forma.ancho) / 2;
    else p.z = (Math.sign(p.z || 1) * forma.fondo) / 2;
  }
  const { x, z } = salirDePadre({ x: p.x, z: p.z + dz, giro: 0 }, lugar);
  return { x, z };
}
