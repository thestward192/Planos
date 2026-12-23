import type { Vector3 } from 'three';
import { CATALOGO } from '../catalogo/indice';
import { V } from '../catalogo/kit/geometria';
import type { Caja } from '../dominio/geometria';
import { alTerreno, type Montado } from './objetos';

export type Vista = 'plano' | 'tres' | 'caminar' | 'sentarse';

/** Espacio que tapan los paneles, en píxeles. La escena se centra en lo que queda libre. */
export interface Margenes {
  izquierda: number;
  derecha: number;
  abajo: number;
}

export interface Pose {
  posicion: Vector3;
  mira: Vector3;
  /** Lente vertical en grados. */
  lente: number;
}

export interface Encuadre {
  ancho: number;
  alto: number;
  margenes: Margenes;
  caja: Caja;
  escenario: Montado | undefined;
  /** Mesa y número de puesto donde se sienta la persona. */
  puesto: { montado: Montado; indice: number } | undefined;
}

export const LENTE_PLANO = 12;
/** De donde uno se sienta a los ojos, y altura de un asiento que no la dice. */
const TORSO = 0.72;
const ALTO_ASIENTO = 0.5;

export const esEditable = (vista: Vista) => vista === 'plano' || vista === 'tres';

/** Punto que mira el público y centro frente al escenario. */
function escena({ escenario, caja }: Encuadre) {
  const centro = V((caja.minX + caja.maxX) / 2, 0, (caja.minZ + caja.maxZ) / 2);
  if (!escenario) return { mira: centro.clone().setY(1.5), frente: centro };
  return {
    mira: alTerreno(escenario.grupo.mira ?? V(0, 3, 0), escenario.lugar),
    frente: alTerreno(V(0, 0, 8), escenario.lugar),
  };
}

function poseSentado(e: Encuadre): Pose | null {
  const { montado, indice } = e.puesto ?? {};
  const puestos = montado?.def.asientos?.(montado.pieza) ?? [];
  const asiento = puestos[(indice ?? 0) % (puestos.length || 1)];
  if (!montado || !asiento) return null;
  const a = (asiento.giro * Math.PI) / 180;
  const ojos = TORSO + (CATALOGO.get(montado.pieza.asientos?.tipo ?? montado.pieza.tipo)?.altoAsiento ?? ALTO_ASIENTO);
  // El grosor de una alfombra no levanta la vista; una tarima sí
  const tarima = asiento.altura > 0.05 ? asiento.altura : 0;
  return {
    // Un poco detrás del centro de la silla, donde van los ojos
    posicion: alTerreno(V(asiento.x + Math.sin(a) * 0.063, ojos + tarima + montado.piso, asiento.z + Math.cos(a) * 0.063), montado.lugar),
    mira: escena(e).mira,
    lente: 60,
  };
}

export function calcularPose(vista: Vista, e: Encuadre): Pose {
  const { ancho, alto, caja, margenes } = e;
  const libreX = Math.max(200, ancho - margenes.izquierda - margenes.derecha);
  const libreY = Math.max(200, alto - margenes.abajo);
  const centro = V((caja.minX + caja.maxX) / 2, 0, (caja.minZ + caja.maxZ) / 2);

  if (vista === 'plano') {
    const metros = Math.max(
      (caja.maxZ - caja.minZ + 6) / ((libreY - 60) / alto),
      (caja.maxX - caja.minX + 5) / (libreX / alto),
    );
    const distancia = metros / 2 / Math.tan((LENTE_PLANO * Math.PI) / 360);
    return { posicion: centro.clone().add(V(0, distancia, 0.01)), mira: centro, lente: LENTE_PLANO };
  }
  if (vista === 'tres') {
    const k = Math.max(1, 1.18 / (libreX / libreY)) * Math.max(1, (alto / libreY) * 0.92);
    const { frente } = escena(e);
    const giro = e.escenario?.lugar.giro ?? 0;
    const desdeFrente = (p: Vector3) => alTerreno(p, { x: frente.x, z: frente.z, giro });
    return {
      posicion: desdeFrente(V(9.5 * k, 4.6 * k, 15.5 * k)),
      mira: desdeFrente(V(0.4, 2.6, -3.2)),
      lente: 42,
    };
  }
  const sentado = vista === 'sentarse' ? poseSentado(e) : null;
  return sentado ?? {
    posicion: V(centro.x - 4, 1.7, caja.maxZ - 3.5),
    mira: escena(e).mira.setY(3),
    lente: 62,
  };
}
