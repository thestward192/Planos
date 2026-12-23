import { cajaDe, entrarA, type Lugar, rectanguloDe, salirDePadre } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import type { Separacion } from '../dominio/imanes';
import type { Punto } from '../dominio/tipos';
import { ladosMedidos, TERRENO } from '../dominio/contorno';
import type { DatoMedido, MedidaEditable } from '../estado/medidas';
import type { Montado } from './objetos';
import { escribirNumero } from '../dominio/numeros';

export interface Cota {
  /** Línea de medida; si falta, solo se ve la etiqueta. */
  linea?: [Punto, Punto];
  centro: Punto;
  texto: string;
  /** Para cuando `texto` no entra en `cabe` metros. Si tampoco entra, la etiqueta no se ve. */
  corto?: string;
  cabe?: number;
  /** Relacionada con lo seleccionado. */
  destacada?: boolean;
  /** Se puede tocar para escribirla. */
  editar?: MedidaEditable;
}

export const enMetros = (n: number) => `${escribirNumero(n)} m`;

export function linea(a: Punto, b: Punto, texto: string, extra: Pick<Cota, 'destacada' | 'editar'> = {}): Cota {
  return { linea: [a, b], centro: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, texto, ...extra };
}

const enLugar = (x: number, z: number, lugar: Lugar): Punto => salirDePadre({ x, z, giro: 0 }, lugar);

/** Medida de una pieza, si declara esa medida y no está bloqueada. */
function deLaPieza({ def, pieza }: Montado, clave: string): Pick<Cota, 'editar'> {
  const m = def.medidas[clave];
  if (!m || pieza.bloqueado || !pieza.id) return {};
  return { editar: { dato: { t: 'pieza', id: pieza.id, clave }, valor: pieza.medidas[clave] ?? m.base, min: m.min, max: m.max } };
}

function cotasDeEscenario(escenario: Montado): Cota[] {
  const { pieza, lugar } = escenario;
  const { ancho = 0, fondo = 0 } = pieza.medidas;
  const [w, d] = [ancho / 2, fondo / 2];
  return [
    linea(enLugar(-w, d + 1.5, lugar), enLugar(w, d + 1.5, lugar), enMetros(ancho), deLaPieza(escenario, 'ancho')),
    linea(enLugar(-w - 2.6, -d, lugar), enLugar(-w - 2.6, d, lugar), enMetros(fondo), deLaPieza(escenario, 'fondo')),
  ];
}

/** Ancho y fondo de una mesa de cuatro lados, justo afuera de su huella. */
function ladosDeMesa(mesa: Montado): Cota[] {
  const { forma } = mesa.def.huella(mesa.pieza);
  const { ancho, fondo } = mesa.pieza.medidas;
  if (forma.t !== 'rect' || ancho === undefined || fondo === undefined) return [];
  const [w, d, x, z] = [ancho / 2, fondo / 2, forma.ancho / 2 + 0.35, forma.fondo / 2 + 0.35];
  const { lugar } = mesa;
  // Con el plano alejado se encimarían con el nombre: ahí queda solo la línea
  return [
    linea(enLugar(-w, z, lugar), enLugar(w, z, lugar), enMetros(ancho), deLaPieza(mesa, 'ancho')),
    linea(enLugar(-x, -d, lugar), enLugar(-x, d, lugar), enMetros(fondo), deLaPieza(mesa, 'fondo')),
  ].map((cota) => ({ ...cota, cabe: Math.min(x, z) * 1.4 }));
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
  const hasta = enLugar(orilla.x, orilla.z, escenario.lugar);
  const { x, z } = mesa.lugar;
  const dato: DatoMedido = { t: 'distancia', id: mesa.pieza.id, centro: { x, z }, hasta };
  const editable = !mesa.pieza.bloqueado && mesa.pieza.id !== '';
  return [linea(mesa.lugar, hasta, texto, {
    destacada: true, ...(editable && { editar: { dato, valor: distancia, min: 0, max: TERRENO.max } }),
  })];
}

/** Espacio hasta los vecinos, mientras se mueve algo. */
export const cotasDeSeparacion = (separaciones: Separacion[]): Cota[] =>
  separaciones.map(({ desde, hasta, metros }) => linea(desde, hasta, enMetros(metros), { destacada: true }));

/** Ancho y fondo si es un rectángulo; si es de forma libre, el largo de cada lado. */
function cotasDeTerreno(contorno: Punto[]): Cota[] {
  const { min, max } = TERRENO;
  if (!rectanguloDe(contorno)) {
    return ladosMedidos(contorno).map(({ desde, hasta, largo, afuera }, indice) => {
      const correr = (p: Punto) => ({ x: p.x + afuera.x * 0.9, z: p.z + afuera.z * 0.9 });
      return linea(correr(desde), correr(hasta), enMetros(largo), {
        editar: { dato: { t: 'lado', indice }, valor: largo, min: 0.5, max },
      });
    });
  }
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const editar = (clave: 'ancho' | 'fondo', valor: number) => ({ editar: { dato: { t: 'terreno' as const, clave }, valor, min, max } });
  return [
    linea({ x: minX, z: maxZ + 0.9 }, { x: maxX, z: maxZ + 0.9 }, enMetros(maxX - minX), editar('ancho', maxX - minX)),
    linea({ x: minX - 0.9, z: minZ }, { x: minX - 0.9, z: maxZ }, enMetros(maxZ - minZ), editar('fondo', maxZ - minZ)),
  ];
}

/** Medidas que se ven sobre el plano. */
export function calcularCotas(contorno: Punto[], montados: Montado[], seleccion: readonly string[]): Cota[] {
  const cotas = cotasDeTerreno(contorno);
  const escenario = montados.find((m) => m.def.familia === 'escenarios');
  for (const m of montados) {
    if (m.def.familia === 'escenarios') cotas.push(...cotasDeEscenario(m));
    if (m.def.familia !== 'mesas') continue;
    const { forma } = m.def.huella(m.pieza);
    // Una mesa girada baja más: el nombre va debajo de lo que ocupa de verdad
    const caja = forma.t === 'rect' ? cajaDe(bordeDeHuella({ forma }, m.lugar)) : null;
    const r = forma.t === 'circulo' ? forma.radio : ((caja?.maxZ ?? 0) - m.lugar.z);
    const sola = seleccion.length === 1 && m.pieza.id === seleccion[0];
    const medida = sola ? deLaPieza(m, 'diametro') : {};
    const texto = medida.editar ? `${m.pieza.nombre} · Ø ${enMetros(medida.editar.valor)}` : m.pieza.nombre;
    if (m.pieza.padre !== null && !sola) {
      // En una sección las mesas van juntas: el nombre va sobre la mesa, o solo el número si está lejos
      const corto = /\d+$/.exec(m.pieza.codigo)?.[0] ?? '';
      cotas.push({ centro: m.lugar, texto, corto, cabe: forma.t === 'circulo' ? r * 2 : Math.min(forma.ancho, forma.fondo) });
      continue;
    }
    cotas.push({ centro: { x: m.lugar.x, z: m.lugar.z + r + 0.9 }, texto, ...medida });
    if (sola) cotas.push(...ladosDeMesa(m));
    if (sola && escenario) cotas.push(...distanciaAEscenario(m, escenario));
  }
  return cotas;
}
