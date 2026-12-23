import { ladosMedidos } from '../dominio/contorno';
import type { Lado } from '../dominio/estirar';
import { enArco, enTerreno, puntosDeForma } from '../dominio/forma';
import { cajaDe, rectanguloDe, salirDePadre } from '../dominio/geometria';
import type { Punto } from '../dominio/tipos';
import type { Sesion } from '../estado/sesion';
import type { Montado } from './objetos';
import type { SeccionMontada } from './secciones';

/** Lo que se puede agarrar para cambiar una forma. */
export type Agarre =
  | { t: 'lado'; lado: Lado }
  /** Radio de un círculo, o el exterior de un arco. */
  | { t: 'radio' }
  | { t: 'radioInt' }
  /** Dónde empieza o termina un arco. */
  | { t: 'angulo'; cual: 'desde' | 'hasta' }
  | { t: 'giro' }
  | { t: 'vertice'; indice: number }
  /** Punto medio de un lado: al moverlo nace una esquina. */
  | { t: 'medio'; indice: number };

/** Punto de control dibujado en el plano. */
export interface Control {
  agarre: Agarre;
  clase: 'control' | 'control medio' | 'control elegido' | 'control girar';
  punto: Punto;
  /** Si está, el control nunca queda pegado a este punto: en piezas pequeñas se corre hacia afuera. */
  centro?: Punto;
  /** Píxeles que se aleja del centro. */
  aparte?: number;
  /** Lado al que pertenece. Si en pantalla es muy corto, el control no se dibuja. */
  lado?: [Punto, Punto];
}

const LADOS: Lado[] = ([-1, 0, 1] as const).flatMap((x) => ([-1, 0, 1] as const).map((z) => ({ x, z })))
  .filter(({ x, z }) => x !== 0 || z !== 0);

/** Ocho puntos de un rectángulo; `en` pasa de sus ejes al terreno. */
function controlesDeRectangulo(
  { ancho, fondo }: { ancho: number; fondo: number },
  en: (x: number, z: number) => Punto,
  sirve: (lado: Lado) => boolean,
): Control[] {
  const [w, d] = [ancho / 2, fondo / 2];
  return LADOS.filter(sirve).map((lado) => ({
    agarre: { t: 'lado', lado },
    clase: 'control',
    punto: en(lado.x * w, lado.z * d),
    centro: en(0, 0),
    ...(lado.x === 0 && { lado: [en(-w, 0), en(w, 0)] }),
    ...(lado.z === 0 && { lado: [en(0, -d), en(0, d)] }),
  }));
}

/** Esquinas para mover y puntos medios para agregar. */
const controlesDeEsquinas = (contorno: Punto[], vertice: number | null): Control[] => [
  ...ladosMedidos(contorno).map(({ medio, desde, hasta }, indice): Control => ({
    agarre: { t: 'medio', indice }, clase: 'control medio', punto: medio, lado: [desde, hasta],
  })),
  ...contorno.map((punto, indice): Control => ({
    agarre: { t: 'vertice', indice }, clase: indice === vertice ? 'control elegido' : 'control', punto,
  })),
];

export function controlesDeSeccion({ sector, lugar, contorno }: SeccionMontada, vertice: number | null): Control[] {
  if (sector.bloqueado) return [];
  const { contorno: forma } = sector;
  const en = (x: number, z: number): Punto => enTerreno([{ x, z }], lugar)[0] ?? lugar;
  const arriba = forma.t === 'arco' ? 0 : cajaDe(puntosDeForma(forma)).minZ;
  const giro: Control = { agarre: { t: 'giro' }, clase: 'control girar', punto: en(0, arriba - 0.01), centro: en(0, 0), aparte: 28 };
  if (forma.t === 'rect') return [giro, ...controlesDeRectangulo(forma, en, () => true)];
  if (forma.t === 'circulo') return [giro, { agarre: { t: 'radio' }, clase: 'control', punto: en(forma.radio, 0), centro: en(0, 0) }];
  if (forma.t === 'libre') return [giro, ...controlesDeEsquinas(contorno, vertice)];
  const { radioInt, radioExt, desde, hasta } = forma;
  const punto = (radio: number, grados: number) => {
    const p = enArco(radio, grados);
    return en(p.x, p.z);
  };
  const [medio, centro] = [(desde + hasta) / 2, (radioInt + radioExt) / 2];
  return [
    giro,
    { agarre: { t: 'radio' }, clase: 'control', punto: punto(radioExt, medio) },
    { agarre: { t: 'radioInt' }, clase: 'control', punto: punto(radioInt, medio) },
    ...(['desde', 'hasta'] as const).map((cual): Control => ({
      agarre: { t: 'angulo', cual }, clase: 'control', punto: punto(centro, forma[cual]),
    })),
  ];
}

/** Sale de las medidas que declara la pieza: ancho y fondo, o diámetro. */
export function controlesDePieza({ def, pieza, lugar }: Montado): Control[] {
  if (pieza.bloqueado) return [];
  const en = (x: number, z: number): Punto => {
    const p = salirDePadre({ x, z, giro: 0 }, lugar);
    return { x: p.x, z: p.z };
  };
  const { forma, dz = 0 } = def.huella(pieza);
  const [w, d] = forma.t === 'circulo' ? [forma.radio, forma.radio] : [forma.ancho / 2, forma.fondo / 2];
  const { ancho, fondo, diametro } = def.medidas;
  const controles: Control[] = [{ agarre: { t: 'giro' }, clase: 'control girar', punto: en(0, dz - d), centro: en(0, 0), aparte: 28 }];
  if (diametro) controles.push({ agarre: { t: 'radio' }, clase: 'control', punto: en(w, 0), centro: en(0, 0) });
  if (ancho || fondo) {
    const medidas = { ancho: pieza.medidas.ancho ?? ancho?.base ?? w * 2, fondo: pieza.medidas.fondo ?? fondo?.base ?? d * 2 };
    controles.push(...controlesDeRectangulo(medidas, en, ({ x, z }) => (x === 0 || !!ancho) && (z === 0 || !!fondo)));
  }
  return controles;
}

export function controlesDeTerreno(contorno: Punto[], { terreno, vertice }: Pick<Sesion, 'terreno' | 'vertice'>): Control[] {
  if (terreno === null) return [];
  const caja = rectanguloDe(contorno);
  if (caja && terreno === 'estirar') {
    const [x0, z0] = [(caja.minX + caja.maxX) / 2, (caja.minZ + caja.maxZ) / 2];
    const medidas = { ancho: caja.maxX - caja.minX, fondo: caja.maxZ - caja.minZ };
    return controlesDeRectangulo(medidas, (x, z) => ({ x: x0 + x, z: z0 + z }), () => true);
  }
  return controlesDeEsquinas(contorno, vertice);
}
