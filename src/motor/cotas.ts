import { type Caja, entrarA, type Lugar, salirDePadre } from '../dominio/geometria';
import type { Separacion } from '../dominio/imanes';
import type { Punto } from '../dominio/tipos';
import type { Montado } from './objetos';
import { escribirNumero } from '../dominio/numeros';

export interface Cota {
  /** Línea de medida; si falta, solo se ve la etiqueta. */
  linea?: [Punto, Punto];
  centro: Punto;
  texto: string;
  /** Relacionada con lo seleccionado. */
  destacada?: boolean;
}

const enMetros = (n: number) => `${escribirNumero(n)} m`;

function linea(a: Punto, b: Punto, texto: string, destacada = false): Cota {
  return { linea: [a, b], centro: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, texto, destacada };
}

const enLugar = (x: number, z: number, lugar: Lugar): Punto => salirDePadre({ x, z, giro: 0 }, lugar);

function cotasDeEscenario({ pieza, lugar }: Montado): Cota[] {
  const { ancho = 0, fondo = 0 } = pieza.medidas;
  const [w, d] = [ancho / 2, fondo / 2];
  return [
    linea(enLugar(-w, d + 1.5, lugar), enLugar(w, d + 1.5, lugar), enMetros(ancho)),
    linea(enLugar(-w - 2.6, -d, lugar), enLugar(-w - 2.6, d, lugar), enMetros(fondo)),
  ];
}

/** Del centro de la mesa a la orilla más cercana de la tarima. */
function distanciaAEscenario(mesa: Montado, escenario: Montado): Cota[] {
  const p = entrarA(mesa.lugar, escenario.lugar);
  const { ancho = 0, fondo = 0 } = escenario.pieza.medidas;
  const orilla = {
    x: Math.max(-ancho / 2, Math.min(ancho / 2, p.x)),
    z: Math.max(-fondo / 2, Math.min(fondo / 2, p.z)),
  };
  const distancia = Math.hypot(p.x - orilla.x, p.z - orilla.z);
  if (distancia <= 1) return [];
  const texto = `a ${enMetros(Math.round(distancia * 10) / 10)}`;
  return [linea(mesa.lugar, enLugar(orilla.x, orilla.z, escenario.lugar), texto, true)];
}

/** Espacio hasta los vecinos, mientras se mueve algo. */
export const cotasDeSeparacion = (separaciones: Separacion[]): Cota[] =>
  separaciones.map(({ desde, hasta, metros }) => linea(desde, hasta, enMetros(metros), true));

/** Medidas que se ven sobre el plano. */
export function calcularCotas({ minX, maxX, minZ, maxZ }: Caja, montados: Montado[], seleccion: readonly string[]): Cota[] {
  const cotas = [
    linea({ x: minX, z: maxZ + 0.9 }, { x: maxX, z: maxZ + 0.9 }, enMetros(maxX - minX)),
    linea({ x: minX - 0.9, z: minZ }, { x: minX - 0.9, z: maxZ }, enMetros(maxZ - minZ)),
  ];
  const escenario = montados.find((m) => m.def.familia === 'escenarios');
  for (const m of montados) {
    if (m.def.familia === 'escenarios') cotas.push(...cotasDeEscenario(m));
    if (m.def.familia !== 'mesas') continue;
    const { forma } = m.def.huella(m.pieza);
    const r = forma.t === 'circulo' ? forma.radio : forma.fondo / 2;
    cotas.push({ centro: { x: m.lugar.x, z: m.lugar.z + r + 0.9 }, texto: m.pieza.nombre });
    if (seleccion.length === 1 && m.pieza.id === seleccion[0] && escenario) cotas.push(...distanciaAEscenario(m, escenario));
  }
  return cotas;
}
