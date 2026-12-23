import { REGLAS_BASE } from '../documentoNuevo';

/** Metros del borde de la mesa redonda al centro de la silla. */
const BORDE_A_SILLA = 0.3;

export const radioDeSillas = (diametro: number) => diametro / 2 + BORDE_A_SILLA;

/** Cuántas sillas caben alrededor de una mesa redonda. */
export const sillasQueCaben = (diametro: number, espacio = REGLAS_BASE.espacioSilla) =>
  Math.floor((2 * Math.PI * radioDeSillas(diametro)) / espacio);
