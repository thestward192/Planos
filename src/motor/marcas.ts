import { type Caja, esquinasDe, type Lugar } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import { buscarProblemas } from '../dominio/problemas';
import { escribirNumero } from '../dominio/numeros';
import type { Punto } from '../dominio/tipos';
import type { Sesion } from '../estado/sesion';
import { controlesDePieza, controlesDeSeccion, controlesDeTerreno } from './agarres';
import type { EnVivo } from './ajuste';
import type { Ayudas } from './arrastre';
import type { Figura } from './capa';
import { calcularCotas, type Cota, cotasDeSeparacion } from './cotas';
import { cotasDeSeccion } from './cotasSeccion';
import type { Montado } from './objetos';
import type { SeccionMontada } from './secciones';

interface Entrada {
  contorno: Punto[];
  montados: Montado[];
  /** Pieza que se está trayendo del catálogo. */
  muestra: Montado | null;
  secciones: SeccionMontada[];
  sesion: Pick<Sesion, 'seleccion' | 'terreno' | 'vertice' | 'dentro'>;
  ayudas: Ayudas;
  /** Lo que se está estirando o girando. */
  vivo: EnVivo;
  recuadro: Caja | null;
}

/** Ángulo sobre la pieza mientras se gira. */
const cotaDeGiro = ({ x, z, giro }: Lugar): Cota =>
  ({ centro: { x, z }, texto: `${escribirNumero(giro)}°`, destacada: true });

/** Todo lo que se dibuja encima de la escena: medidas, selección, guías y piezas mal puestas. */
export function calcularMarcas({ contorno: guardado, montados, muestra, secciones, sesion, ayudas, vivo, recuadro }: Entrada) {
  const contorno = vivo.contorno ?? guardado;
  const { seleccion } = sesion;
  const todos = muestra ? [...montados, muestra] : montados;
  const elegidas = muestra ? [muestra.pieza.id] : seleccion;
  const ocupados = todos.map((m) => ({ id: m.pieza.id, huella: m.def.huella(m.pieza), lugar: m.lugar, padre: m.pieza.padre }));
  const puestas = secciones.map((s) => ({ id: s.sector.id, contorno: s.contorno }));
  const problemas = buscarProblemas(contorno, ocupados, puestas);

  const figuras: Figura[] = [];
  for (const { id, contorno: puntos } of puestas) {
    if (problemas.has(id)) figuras.push({ clase: 'problema', puntos });
    if (id === sesion.dentro) figuras.push({ clase: 'dentro', puntos });
    if (elegidas.includes(id)) figuras.push({ clase: 'seleccion-borde', puntos }, { clase: 'seleccion', puntos });
  }
  for (const { id, huella, lugar } of ocupados) {
    if (problemas.has(id)) figuras.push({ clase: 'problema', puntos: bordeDeHuella(huella, lugar) });
  }
  for (const { id, huella, lugar } of ocupados) {
    if (!elegidas.includes(id)) continue;
    const puntos = bordeDeHuella(huella, lugar, 0.05);
    figuras.push({ clase: 'seleccion-borde', puntos }, { clase: 'seleccion', puntos });
  }
  if (sesion.terreno) figuras.push({ clase: 'seleccion-borde', puntos: contorno }, { clase: 'seleccion', puntos: contorno });
  const sola = seleccion.length === 1 && !muestra ? montados.find((m) => m.pieza.id === seleccion[0]) : undefined;
  const seccion = seleccion.length === 1 && !muestra ? secciones.find((s) => s.sector.id === seleccion[0]) : undefined;
  const girada = sola?.lugar ?? seccion?.lugar;
  for (const { desde, hasta } of [...ayudas.guias, ...vivo.guias]) figuras.push({ clase: 'guia', puntos: [desde, hasta] });
  if (recuadro) figuras.push({ clase: 'recuadro', puntos: esquinasDe(recuadro) });

  return {
    cotas: [
      ...calcularCotas(contorno, todos, elegidas),
      ...secciones.flatMap((s) => cotasDeSeccion(s, s === seccion)),
      ...cotasDeSeparacion(ayudas.separaciones),
      ...(girada && vivo.girando ? [cotaDeGiro(girada)] : []),
    ],
    figuras,
    controles: sola ? controlesDePieza(sola)
      : seccion ? controlesDeSeccion(seccion, sesion.vertice) : controlesDeTerreno(contorno, sesion),
  };
}
