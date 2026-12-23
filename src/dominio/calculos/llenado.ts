import { puntosDeForma } from '../forma';
import { cajaDe, cercaDelBorde, estaDentro, type Lugar, normalizarGiro, salirDePadre } from '../geometria';
import { bordeDeHuella, type Huella } from '../huella';
import { seEnciman } from '../problemas';
import type { Forma, Punto } from '../tipos';

export interface PedidoDeLlenado {
  forma: Forma;
  /** De una mesa, con sus sillas en uso. */
  huella: Huella;
  patron: 'cuadricula' | 'intercalado' | 'curva';
  /** Pasillo entre mesas, y espacio libre hasta la orilla de la sección. Metros. */
  separacion: number;
  margen: number;
  cantidad: number;
  /** Lo que ya está y no se mueve. Todo se mide desde la sección. */
  ocupados: { huella: Huella; lugar: Lugar }[];
  escenario: Punto | null;
  /** Girar cada mesa hacia el escenario. */
  orientar: boolean;
}

/** Perdona redondeos: una mesa que entra justa, entra. */
const NADA = 1e-6;
const FASES = [0, 0.125, -0.125, 0.25, -0.25, 0.375, -0.375, 0.5];
/** Con muchas mesas correr la cuadrícula ya casi no suma, y cuesta. */
const MUCHAS = 150;

const centroDe = ({ dz = 0 }: Huella, lugar: Lugar): Punto => salirDePadre({ x: 0, z: dz, giro: 0 }, lugar);

/** Cuántas entran en fila: n mesas y n - 1 pasillos. */
const enFila = (lado: number, mesa: number, pasillo: number) =>
  Math.max(0, Math.floor((lado + pasillo + NADA) / (mesa + pasillo)));

/** Dónde poner las mesas, de la más cercana al escenario a la más lejana. `caben` cuenta todas las que entrarían. */
export function llenar(pedido: PedidoDeLlenado): { lugares: Lugar[]; caben: number } {
  const { forma, huella, patron, separacion, margen, cantidad, ocupados, escenario, orientar } = pedido;
  const contorno = puntosDeForma(forma);
  const caja = cajaDe(contorno);
  const centro = { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };
  const redonda = huella.forma.t === 'circulo';
  const ancho = huella.forma.t === 'circulo' ? huella.forma.radio * 2 : huella.forma.ancho;
  const fondo = huella.forma.t === 'circulo' ? huella.forma.radio * 2 : huella.forma.fondo;

  /** El frente de una mesa mira a -Z, igual que quien se sienta en giro 0. */
  const conGiro = ({ x, z }: Punto): Lugar =>
    ({ x, z, giro: orientar && escenario ? normalizarGiro((Math.atan2(x - escenario.x, z - escenario.z) * 180) / Math.PI) : 0 });

  function entra(lugar: Lugar): boolean {
    if (huella.forma.t === 'circulo') {
      const c = centroDe(huella, lugar);
      return estaDentro(contorno, c) && !cercaDelBorde(contorno, c, huella.forma.radio + margen - NADA);
    }
    const borde = bordeDeHuella(huella, lugar, margen - NADA);
    // La segunda parte es por las esquinas que entran en la sección, como en una L
    return borde.every((p) => estaDentro(contorno, p)) && !contorno.some((p) => estaDentro(borde, p));
  }

  function choca(lugar: Lugar, otro: { huella: Huella; lugar: Lugar }): boolean {
    if (huella.forma.t === 'circulo' && otro.huella.forma.t === 'circulo') {
      const [a, b] = [centroDe(huella, lugar), centroDe(otro.huella, otro.lugar)];
      return Math.hypot(a.x - b.x, a.z - b.z) < huella.forma.radio + otro.huella.forma.radio + separacion - NADA;
    }
    const extra = separacion / 2 - NADA;
    return seEnciman(bordeDeHuella(huella, lugar, extra), bordeDeHuella(otro.huella, otro.lugar, extra));
  }

  /** De los lugares posibles, los que sirven. */
  function filtrar(filas: Punto[][]): Lugar[][] {
    const puestas: Lugar[] = [];
    return filas.map((fila) => fila.map(conGiro).filter((lugar) => {
      if (!entra(lugar) || ocupados.some((o) => choca(lugar, o))) return false;
      // Las redondas ya salen separadas; una rectangular girada puede tocar a su vecina
      if (!redonda && orientar && puestas.some((p) => choca(lugar, { huella, lugar: p }))) return false;
      puestas.push(lugar);
      return true;
    }));
  }

  const pasoX = ancho + separacion;
  const nx = enFila(caja.maxX - caja.minX - 2 * margen, ancho, separacion);
  // Intercaladas, las redondas se acomodan en el hueco de la fila anterior
  const pasoZ = patron === 'intercalado' && redonda ? pasoX * Math.sqrt(0.75) : fondo + separacion;
  const libreZ = caja.maxZ - caja.minZ - 2 * margen - fondo;
  const nz = libreZ < -NADA ? 0 : Math.floor(libreZ / pasoZ + NADA) + 1;

  function rectas(faseX: number, faseZ: number): Punto[][] {
    return Array.from({ length: nz + 1 }, (_, j) => {
      const corre = faseX + (patron === 'intercalado' && j % 2 === 1 ? 0.5 : 0);
      return Array.from({ length: nx + 2 }, (_, i) => ({
        x: centro.x + (i - (nx - 1) / 2 - (corre > 0 ? 1 : 0) + corre) * pasoX,
        z: centro.z + (j - (nz - 1) / 2 + faseZ) * pasoZ,
      }));
    });
  }

  function curvas(fase: number): Lugar[][] {
    const foco = forma.t === 'arco' ? { x: 0, z: 0 } : escenario ?? { x: centro.x, z: caja.minZ - (caja.maxZ - caja.minZ) };
    const lejos = contorno.map((p) => Math.hypot(p.x - foco.x, p.z - foco.z));
    const cerca = forma.t === 'arco' ? forma.radioInt : estaDentro(contorno, foco) ? 0 : distanciaA(contorno, foco);
    const medio = forma.t === 'arco'
      ? (((forma.desde + forma.hasta) / 2) * Math.PI) / 180
      : Math.atan2(centro.x - foco.x, centro.z - foco.z);
    const filas: Lugar[][] = [];
    for (let r = cerca + margen + fondo / 2 + fase * pasoZ; r <= Math.max(...lejos); r += pasoZ) {
      if (r < pasoX / 2) continue;
      const abre = 2 * Math.asin(pasoX / (2 * r));
      const entran = Math.floor((2 * Math.PI) / abre + NADA);
      const fila = (corre: number) => filtrar([Array.from({ length: entran }, (_, i) => {
        const a = medio + (i - Math.floor(entran / 2) + corre) * abre;
        return { x: foco.x + r * Math.sin(a), z: foco.z + r * Math.cos(a) };
      })])[0] ?? [];
      const [derecha, corrida] = [fila(0), fila(0.5)];
      filas.push(corrida.length > derecha.length ? corrida : derecha);
    }
    return filas;
  }

  const total = (filas: Lugar[][]) => filas.reduce((n, f) => n + f.length, 0);
  const fases = nx * nz > MUCHAS ? [0, 0.5] : FASES;
  let mejor: Lugar[][] = [];
  const probar = (filas: Lugar[][]) => { if (total(filas) > total(mejor)) mejor = filas; };
  if (patron === 'curva') fases.forEach((f) => { probar(curvas(Math.abs(f))); });
  else if (patron === 'cuadricula' && forma.t === 'rect') probar(filtrar(rectas(0, 0)));
  // En las otras formas se corre la cuadrícula hasta que entren más; en empate queda la más centrada
  else for (const fz of fases) for (const fx of fases) probar(filtrar(rectas(fx, fz)));

  const caben = total(mejor);
  const lejania = (fila: Lugar[]) => {
    if (!escenario) return fila[0]?.z ?? 0;
    return Math.min(...fila.map((p) => Math.hypot(p.x - escenario.x, p.z - escenario.z)));
  };
  const lugares: Lugar[] = [];
  for (const fila of mejor.filter((f) => f.length > 0).sort((a, b) => lejania(a) - lejania(b))) {
    const faltan = Math.min(fila.length, cantidad - lugares.length);
    if (faltan <= 0) break;
    // Una fila incompleta queda al centro
    const desde = Math.floor((fila.length - faltan) / 2);
    lugares.push(...fila.toSorted((a, b) => a.x - b.x).slice(desde, desde + faltan));
  }
  return { lugares, caben };
}

function distanciaA(contorno: Punto[], p: Punto): number {
  return Math.min(...contorno.map((a, i) => {
    const b = contorno[(i + 1) % contorno.length] ?? a;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p.x - a.x - k * dx, p.z - a.z - k * dz);
  }));
}
