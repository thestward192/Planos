import type { Limite } from './estirar';
import { cajaDe, type Lugar, salirDePadre } from './geometria';
import { redondear } from './numeros';
import type { Forma, Punto } from './tipos';

/** Límites de una sección, en metros y grados. El paso es el de los deslizadores. */
export const SECCION = {
  lado: { min: 1, max: 100, paso: 0.5 },
  radio: { min: 0.5, max: 60, paso: 0.25 },
  radioInterior: { min: 0, max: 59, paso: 0.25 },
  /** Lo mínimo entre el radio interior y el exterior. */
  grueso: 1,
  angulo: { min: -180, max: 180, paso: 5 },
  /** Lo mínimo que abre un arco. */
  apertura: 10,
  altura: { min: 0, max: 6, paso: 0.1 },
} as const satisfies Record<string, Limite | number>;

type Arco = Extract<Forma, { t: 'arco' }>;
const rad = (grados: number) => (grados * Math.PI) / 180;

/** Punto de un arco. 0° mira hacia el público y crece hacia la derecha. */
export const enArco = (radio: number, grados: number): Punto =>
  ({ x: radio * Math.sin(rad(grados)), z: radio * Math.cos(rad(grados)) });

function curva(radio: number, desde: number, hasta: number, tramos: number): Punto[] {
  return Array.from({ length: tramos + 1 }, (_, i) => enArco(radio, desde + ((hasta - desde) * i) / tramos));
}

/**
 * Lados de una forma, cada uno como una línea de puntos; el siguiente empieza donde termina el anterior.
 * Rectángulo: fondo, derecha, frente, izquierda. Arco: exterior, un costado, interior, el otro. Círculo: uno solo.
 */
export function ladosDeForma(forma: Forma): Punto[][] {
  if (forma.t === 'circulo') return [curva(forma.radio, 0, 360, 48)];
  if (forma.t === 'arco') {
    const { radioInt, radioExt, desde, hasta } = forma;
    const tramos = Math.max(4, Math.ceil((hasta - desde) / 6));
    return [
      curva(radioExt, desde, hasta, tramos),
      [enArco(radioExt, hasta), enArco(radioInt, hasta)],
      curva(radioInt, hasta, desde, tramos),
      [enArco(radioInt, desde), enArco(radioExt, desde)],
    ];
  }
  const puntos = forma.t === 'libre' ? forma.puntos : esquinas(forma.ancho, forma.fondo);
  return puntos.map((p, i) => [p, puntos[(i + 1) % puntos.length] ?? p]);
}

const esquinas = (ancho: number, fondo: number): Punto[] => {
  const [x, z] = [ancho / 2, fondo / 2];
  return [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }];
};

/** Contorno cerrado, respecto a la sección. */
export const puntosDeForma = (forma: Forma): Punto[] =>
  ladosDeForma(forma).flatMap((lado) => lado.slice(0, -1))
    // Un arco sin radio interior llega a un solo punto
    .filter((p, i, todos) => i === 0 || Math.hypot(p.x - (todos[i - 1]?.x ?? 0), p.z - (todos[i - 1]?.z ?? 0)) > 1e-6);

export const enTerreno = (puntos: Punto[], lugar: Lugar): Punto[] =>
  puntos.map((p) => {
    const { x, z } = salirDePadre({ ...p, giro: 0 }, lugar);
    return { x, z };
  });

export const contornoDeSeccion = (forma: Forma, lugar: Lugar): Punto[] => enTerreno(puntosDeForma(forma), lugar);

export const centroDeCaja = (puntos: Punto[]): Punto => {
  const { minX, maxX, minZ, maxZ } = cajaDe(puntos);
  return { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
};

/** Forma nueva y dónde queda su origen, visto desde el anterior. */
export interface FormaCorrida {
  forma: Forma;
  corrido: Punto;
}

/** Una forma libre se mide desde el centro de su caja, para girar sobre sí misma. */
export function recentrar(forma: Forma): FormaCorrida {
  if (forma.t !== 'libre') return { forma, corrido: { x: 0, z: 0 } };
  const c = centroDeCaja(forma.puntos);
  const corrido = { x: redondear(c.x, 4), z: redondear(c.z, 4) };
  const puntos = forma.puntos.map((p) => ({ x: redondear(p.x - corrido.x, 4), z: redondear(p.z - corrido.z, 4) }));
  return { forma: { t: 'libre', puntos }, corrido };
}

/** Cambia el tipo de forma ocupando más o menos el mismo espacio. */
export function convertirForma(forma: Forma, t: Forma['t']): FormaCorrida {
  if (forma.t === t) return { forma, corrido: { x: 0, z: 0 } };
  const puntos = puntosDeForma(forma);
  const c = cajaDe(puntos);
  const centro = centroDeCaja(puntos);
  const entre = (valor: number, { min, max }: Limite) => redondear(Math.min(max, Math.max(min, valor)));
  const ancho = entre(c.maxX - c.minX, SECCION.lado);
  const fondo = entre(c.maxZ - c.minZ, SECCION.lado);
  if (t === 'rect') return { forma: { t, ancho, fondo }, corrido: centro };
  if (t === 'circulo') return { forma: { t, radio: entre(Math.min(ancho, fondo) / 2, SECCION.radio) }, corrido: centro };
  if (t === 'arco') {
    const abre = 40;
    const radioExt = entre(ancho / 2 / Math.sin(rad(abre)), { ...SECCION.radio, min: 2 });
    const nueva: Arco = {
      t, radioExt, radioInt: entre(radioExt - fondo, { ...SECCION.radioInterior, max: radioExt - SECCION.grueso }),
      desde: -abre, hasta: abre,
    };
    const suCentro = centroDeCaja(puntosDeForma(nueva));
    return { forma: nueva, corrido: { x: centro.x - suCentro.x, z: centro.z - suCentro.z } };
  }
  // Las curvas pasan con pocas esquinas, para que se puedan mover una por una
  if (forma.t === 'circulo') return { forma: { t, puntos: curva(forma.radio, 0, 360, 8).slice(0, -1).map(aCentimetros) }, corrido: { x: 0, z: 0 } };
  if (forma.t === 'arco') {
    const { radioInt, radioExt, desde, hasta } = forma;
    const adentro = radioInt < 0.5 ? [{ x: 0, z: 0 }] : curva(radioInt, hasta, desde, 4);
    return recentrar({ t, puntos: [...curva(radioExt, desde, hasta, 4), ...adentro].map(aCentimetros) });
  }
  return { forma: { t, puntos }, corrido: { x: 0, z: 0 } };
}

const aCentimetros = ({ x, z }: Punto): Punto => ({ x: redondear(x), z: redondear(z) });
