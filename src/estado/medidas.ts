import { ponerLargo, terrenoConMedidas } from '../dominio/contorno';
import { aSuPadre } from '../dominio/geometria';
import { redondear } from '../dominio/numeros';
import type { Punto } from '../dominio/tipos';
import type { AlmacenVivo } from './almacen';

/** A qué dato corresponde una medida que se ve en el plano. */
export type DatoMedido =
  | { t: 'terreno'; clave: 'ancho' | 'fondo' }
  /** Largo de un lado de un terreno de forma libre. */
  | { t: 'lado'; indice: number }
  | { t: 'pieza'; id: string; clave: string }
  /** De `centro`, donde está la pieza, a un punto fijo del terreno. */
  | { t: 'distancia'; id: string; centro: Punto; hasta: Punto };

export interface MedidaEditable {
  dato: DatoMedido;
  valor: number;
  min: number;
  max: number;
}

/** Aplica una medida escrita sobre el plano. Devuelve falso si la forma no lo permite. */
export function escribirMedida(almacen: AlmacenVivo, dato: DatoMedido, valor: number): boolean {
  const { documento, cambiarDocumento, cambiarPieza, mover } = almacen.getState();
  const { terreno } = documento;
  if (dato.t === 'pieza') {
    cambiarPieza(dato.id, { medidas: { [dato.clave]: valor } });
    return true;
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
