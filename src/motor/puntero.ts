import { Mesh, type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { entrarA } from '../dominio/geometria';
import type { Huella } from '../dominio/huella';
import type { Punto } from '../dominio/tipos';
import type { Montado, Objetos } from './objetos';

export interface EnPantalla {
  clientX: number;
  clientY: number;
}

const seVe = ({ material }: Mesh) => !Array.isArray(material) && !material.transparent;

/** Distancia de un punto a la huella, en metros; 0 si está encima. */
function distanciaAHuella(p: Punto, { def, pieza, lugar }: Montado): number {
  const { forma, dz = 0 }: Huella = def.huella(pieza);
  const q = entrarA(p, lugar);
  if (forma.t === 'circulo') return Math.max(0, Math.hypot(q.x, q.z - dz) - forma.radio);
  return Math.hypot(
    Math.max(0, Math.abs(q.x) - forma.ancho / 2),
    Math.max(0, Math.abs(q.z - dz) - forma.fondo / 2),
  );
}

const area = ({ def, pieza }: Montado) => {
  const { forma } = def.huella(pieza);
  return forma.t === 'circulo' ? Math.PI * forma.radio ** 2 : forma.ancho * forma.fondo;
};

/** Pasa de la pantalla al terreno y encuentra qué pieza hay debajo del puntero. */
export function crearPuntero(lienzo: HTMLElement, camara: PerspectiveCamera) {
  const rayo = new Raycaster();
  const suelo = new Plane(new Vector3(0, 1, 0), 0);
  const v = new Vector3();

  function apuntar({ clientX, clientY }: EnPantalla) {
    const { left, top, width, height } = lienzo.getBoundingClientRect();
    rayo.setFromCamera(new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2), camara);
  }

  /** Punto del terreno bajo el puntero, a cierta altura. Null si se apunta al cielo. */
  function enSuelo(donde: EnPantalla, altura = 0): Punto | null {
    apuntar(donde);
    suelo.constant = -altura;
    const p = rayo.ray.intersectPlane(suelo, v);
    return p && { x: p.x, z: p.z };
  }

  return {
    enSuelo,
    /** Cuántos metros del terreno mide un píxel, en ese punto. */
    metrosPorPixel(donde: EnPantalla): number {
      const a = enSuelo(donde);
      const b = enSuelo({ clientX: donde.clientX + 1, clientY: donde.clientY });
      return a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0;
    },
    /** En el plano cuenta la huella; `margen` en metros ayuda a tocar piezas pequeñas con el dedo. */
    piezaEnPlano(donde: EnPantalla, montados: Montado[], margen = 0): Montado | null {
      const p = enSuelo(donde);
      if (!p) return null;
      const cerca = montados
        .map((m) => ({ m, lejos: distanciaAHuella(p, m) }))
        .filter(({ lejos }) => lejos <= margen)
        // Primero la que está debajo; entre varias, la más pequeña: una silla sobre una mesa se puede tocar
        .sort((a, b) => a.lejos - b.lejos || area(a.m) - area(b.m));
      return cerca[0]?.m ?? null;
    },
    /** En 3D cuenta lo que se ve, sin haces de luz ni vidrios. */
    piezaEn3D(donde: EnPantalla, { lista, mallasRepetidas, piezaDe }: Objetos): { montado: Montado; altura: number } | null {
      apuntar(donde);
      const mallas = new Map<Mesh, Montado>();
      for (const m of lista()) {
        m.grupo.raiz.traverse((o) => {
          if (o instanceof Mesh && o.visible && seVe(o)) mallas.set(o, m);
        });
      }
      const choque = rayo.intersectObjects([...mallas.keys(), ...mallasRepetidas().filter(seVe)], false)[0];
      const montado = choque && (piezaDe(choque) ?? mallas.get(choque.object as Mesh));
      return montado ? { montado, altura: Math.max(0, choque.point.y) } : null;
    },
  };
}

export type Puntero = ReturnType<typeof crearPuntero>;
