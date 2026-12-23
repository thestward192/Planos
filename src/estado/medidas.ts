import { ponerLargo, terrenoConMedidas } from '../dominio/contorno';
import { aSuPadre } from '../dominio/geometria';
import { redondear } from '../dominio/numeros';
import { SECCION } from '../dominio/forma';
import type { Forma, Punto } from '../dominio/tipos';
import type { AlmacenVivo } from './almacen';

/** A qué dato corresponde una medida que se ve en el plano. */
export type DatoMedido =
  | { t: 'terreno'; clave: 'ancho' | 'fondo' }
  /** Largo de un lado de un terreno de forma libre. */
  | { t: 'lado'; indice: number }
  | { t: 'pieza'; id: string; clave: string }
  /** Medida de la forma de una sección. */
  | { t: 'seccion'; id: string; clave: 'ancho' | 'fondo' | 'diametro' | 'radioInt' | 'radioExt' }
  /** Largo de un lado de una sección de forma libre. */
  | { t: 'ladoDeSeccion'; id: string; indice: number }
  /** De `centro`, donde está la pieza, a un punto fijo del terreno. */
  | { t: 'distancia'; id: string; centro: Punto; hasta: Punto };

export interface MedidaEditable {
  dato: DatoMedido;
  valor: number;
  min: number;
  max: number;
}

/** La misma forma con una medida cambiada. Null si no se puede. */
function conMedida(forma: Forma, dato: Extract<DatoMedido, { id: string; t: 'seccion' | 'ladoDeSeccion' }>, valor: number): Forma | null {
  if (dato.t === 'ladoDeSeccion') {
    const puntos = forma.t === 'libre' ? ponerLargo(forma.puntos, dato.indice, valor, SECCION.lado) : null;
    return puntos && { t: 'libre', puntos };
  }
  if (forma.t === 'circulo') return { ...forma, radio: valor / 2 };
  return { ...forma, [dato.clave]: valor };
}

/** Aplica una medida escrita sobre el plano. Devuelve falso si la forma no lo permite. */
export function escribirMedida(almacen: AlmacenVivo, dato: DatoMedido, valor: number): boolean {
  const { documento, cambiarDocumento, cambiarPieza, mover } = almacen.getState();
  const { terreno } = documento;
  if (dato.t === 'pieza') {
    cambiarPieza(dato.id, { medidas: { [dato.clave]: valor } });
    return true;
  }
  if (dato.t === 'seccion' || dato.t === 'ladoDeSeccion') {
    const o = documento.objetos[dato.id];
    const forma = o?.clase === 'sector' ? conMedida(o.contorno, dato, valor) : null;
    if (forma) almacen.getState().cambiarForma(dato.id, { forma, corrido: { x: 0, z: 0 } });
    return forma !== null;
  }
  if (dato.t === 'distancia') {
    const { id, centro, hasta } = dato;
    const [dx, dz] = [centro.x - hasta.x, centro.z - hasta.z];
    const k = valor / (Math.hypot(dx, dz) || 1);
    const punto = { x: redondear(hasta.x + dx * k, 3), z: redondear(hasta.z + dz * k, 3) };
    mover([{ id, ...aSuPadre(documento.objetos, id, punto) }]);
    return true;
  }
  const contorno = dato.t === 'lado'
    ? ponerLargo(terreno.contorno, dato.indice, valor)
    : terrenoConMedidas(terreno.contorno, { [dato.clave]: valor });
  if (contorno) cambiarDocumento({ terreno: { ...terreno, contorno } });
  return contorno !== null;
}
