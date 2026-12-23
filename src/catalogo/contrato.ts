import type { BufferGeometry, Group, Material, Vector3 } from 'three';
import type { Huella } from '../dominio/huella';
import type { Pieza } from '../dominio/tipos';
import type { Kit } from './kit/kit';

/** Lo que cada archivo del catálogo exporta. Ver docs/CATALOGO.md. */

export interface DefMedida {
  base: number;
  min: number;
  max: number;
  paso: number;
  unidad: 'm' | '';
}

/** Un puesto, respecto a la pieza. Metros y grados. */
export interface Asiento {
  x: number;
  z: number;
  giro: number;
  /** Altura del piso donde se apoya la silla. */
  altura: number;
}

/** Puntos, respecto a la pieza, donde el motor pone su grupo fijo de luces reales. */
export interface Iluminacion {
  colores: readonly [string, string];
  foco: { desde: Vector3; hacia: Vector3 };
  brillo: Vector3;
  barridos: readonly [Vector3, Vector3];
  /** Frente de la tarima: los barridos caen en el público desde aquí. */
  frente: number;
}

export interface Grupo {
  raiz: Group;
  /** `encendido` va de 0 (apagado) a 1. */
  animar?: (segundos: number, encendido: number) => void;
  verHaces?: (visible: boolean) => void;
  iluminacion?: Iluminacion;
  /** Hacia dónde mira el público. */
  mira?: Vector3;
  /** Dónde iría la luz de una vela. */
  vela?: Vector3;
}

export interface ParteDeSilla {
  geometria: BufferGeometry;
  material: Material;
}

export interface DefPieza {
  tipo: string;
  familia: 'escenarios' | 'mesas' | 'asientos';
  nombre: string;
  medidas: Record<string, DefMedida>;
  /** El primero de cada lista es el valor inicial. */
  estilos: Record<string, readonly [string, ...string[]]>;
  opciones: Record<string, boolean>;
  /** Colores de muestra por estilo y valor, para elegirlos a la vista en el panel. */
  muestras?: Record<string, Readonly<Record<string, readonly string[]>>>;
  /** Medidas o estilos que solo cuentan con una opción encendida: campo → opción. El panel los esconde sin ella. */
  soloCon?: Readonly<Record<string, string>>;
  asientoBase?: NonNullable<Pieza['asientos']>;
  /** Solo asientos: altura en metros a la que uno se sienta. */
  altoAsiento?: number;
  huella: (p: Pieza) => Huella;
  /** Contra qué se choca al caminar. Si falta, se usa la huella. */
  choque?: (p: Pieza) => Huella;
  asientos?: (p: Pieza) => Asiento[];
  /** Solo la geometría propia; las sillas las pone el motor con `asientos`. */
  construir: (p: Pieza, kit: Kit) => Grupo;
  /** Solo asientos: partes que el motor repite por instancias. */
  partes?: (estilo: Pieza['estilo'], kit: Kit) => ParteDeSilla[];
}

export const definirPieza = (definicion: DefPieza): DefPieza => definicion;

/** Los puestos son parte de la pieza, como en un sofá: no se le ponen sillas. */
export const ASIENTO_INTEGRADO = 'integrado';

/** Cuántos puestos caben según las medidas: se le piden de más y la pieza pone su límite. */
export const puestosQueCaben = (def: DefPieza, p: Pieza): number =>
  (p.asientos && def.asientos ? def.asientos({ ...p, asientos: { ...p.asientos, cantidad: 9999 } }).length : 0);

/** Opción guardada o, si el documento no la trae, la inicial del catálogo. */
export const opcion = (p: Pieza, def: DefPieza['opciones'], clave: string): boolean =>
  p.opciones[clave] ?? def[clave] ?? false;

/** Medida guardada o, si el documento no la trae, la inicial del catálogo. */
export const medida = (p: Pieza, def: DefPieza['medidas'], clave: string): number =>
  p.medidas[clave] ?? def[clave]?.base ?? 0;
