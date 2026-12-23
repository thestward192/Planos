import type { CambiosPieza } from '../estado/acciones';
import type { Pieza } from '../dominio/tipos';
import { ASIENTO_INTEGRADO, type DefPieza, puestosQueCaben } from './contrato';
import { CATALOGO, piezaDeCatalogo } from './indice';

type DeCatalogo = Pick<Pieza, 'tipo' | 'nombre' | 'medidas' | 'estilo' | 'opciones' | 'asientos'>;

/** Piezas por las que se puede cambiar esta. */
export const tiposComo = (tipo: string): DefPieza[] => {
  const familia = CATALOGO.get(tipo)?.familia;
  return [...CATALOGO.values()].filter((d) => d.familia === familia);
};

const comunes = <T>(previos: Record<string, T>, nuevos: Record<string, T>, sirve: (clave: string, valor: T) => boolean) =>
  ({ ...nuevos, ...Object.fromEntries(Object.entries(previos).filter(([k, v]) => k in nuevos && sirve(k, v))) });

/**
 * La pieza convertida en otra de su familia: toma las medidas propias del tipo nuevo
 * y conserva tela, opciones y las sillas que quepan.
 */
export function conTipo<T extends Pieza>(p: T, tipo: string): T {
  const [def, vieja] = [CATALOGO.get(tipo), CATALOGO.get(p.tipo)];
  if (!def || tipo === p.tipo) return p;
  const base = piezaDeCatalogo(tipo);
  const { altoTarima } = p.medidas;
  const nueva = {
    ...p,
    tipo,
    nombre: p.nombre === vieja?.nombre ? def.nombre : p.nombre,
    medidas: { ...base.medidas, ...(altoTarima !== undefined && 'altoTarima' in base.medidas && { altoTarima }) },
    estilo: comunes(p.estilo, base.estilo, (k, v) => def.estilos[k]?.includes(v) ?? false),
    opciones: comunes(p.opciones, base.opciones, () => true),
    asientos: base.asientos,
  } as T;
  if (!nueva.asientos) delete nueva.asientos;
  if (!nueva.asientos || !p.asientos) return nueva;
  // Un sillón bajo no va en una mesa alta: solo se conserva la silla si las dos mesas usan la misma clase
  const mismaClase = vieja?.asientoBase?.tipo === nueva.asientos.tipo;
  const integrados = nueva.asientos.tipo === ASIENTO_INTEGRADO;
  const caben = puestosQueCaben(def, nueva);
  nueva.asientos = {
    ...nueva.asientos,
    ...(mismaClase && { tipo: p.asientos.tipo }),
    cantidad: Math.min(caben, integrados && !mismaClase ? nueva.asientos.cantidad : p.asientos.cantidad),
  };
  return nueva;
}

const reemplazar = <T>(previos: Record<string, T>, nuevos: Record<string, T>): Record<string, T | undefined> =>
  ({ ...Object.fromEntries(Object.keys(previos).map((k) => [k, undefined])), ...nuevos });

/** Lo que hay que pasarle a `cambiarPieza` para cambiar de tipo. Lugar, giro, sección y código no se tocan. */
export function cambiosDeTipo(p: Pieza, tipo: string): CambiosPieza {
  const n: DeCatalogo = conTipo(p, tipo);
  return {
    tipo: n.tipo,
    nombre: n.nombre,
    medidas: reemplazar(p.medidas, n.medidas),
    estilo: reemplazar(p.estilo, n.estilo),
    opciones: reemplazar(p.opciones, n.opciones),
    asientos: n.asientos,
  };
}
