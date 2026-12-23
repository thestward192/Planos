import { type Caja, esquinasDe } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import { buscarProblemas } from '../dominio/problemas';
import type { Punto } from '../dominio/tipos';
import type { Ayudas } from './arrastre';
import type { Figura } from './capa';
import { calcularCotas, cotasDeSeparacion } from './cotas';
import type { Montado } from './objetos';

interface Entrada {
  contorno: Punto[];
  terreno: Caja;
  montados: Montado[];
  /** Pieza que se está trayendo del catálogo. */
  muestra: Montado | null;
  seleccion: readonly string[];
  ayudas: Ayudas;
  recuadro: Caja | null;
}

/** Todo lo que se dibuja encima de la escena: medidas, selección, guías y piezas mal puestas. */
export function calcularMarcas({ contorno, terreno, montados, muestra, seleccion, ayudas, recuadro }: Entrada) {
  const todos = muestra ? [...montados, muestra] : montados;
  const elegidas = muestra ? [muestra.pieza.id] : seleccion;
  const ocupados = todos.map((m) => ({ id: m.pieza.id, huella: m.def.huella(m.pieza), lugar: m.lugar }));
  const problemas = buscarProblemas(contorno, ocupados);

  const figuras: Figura[] = [];
  for (const { id, huella, lugar } of ocupados) {
    if (problemas.has(id)) figuras.push({ clase: 'problema', puntos: bordeDeHuella(huella, lugar) });
  }
  for (const { id, huella, lugar } of ocupados) {
    if (!elegidas.includes(id)) continue;
    const puntos = bordeDeHuella(huella, lugar, 0.05);
    figuras.push({ clase: 'seleccion-borde', puntos }, { clase: 'seleccion', puntos });
  }
  for (const { desde, hasta } of ayudas.guias) figuras.push({ clase: 'guia', puntos: [desde, hasta] });
  if (recuadro) figuras.push({ clase: 'recuadro', puntos: esquinasDe(recuadro) });

  return {
    cotas: [...calcularCotas(terreno, todos, elegidas), ...cotasDeSeparacion(ayudas.separaciones)],
    figuras,
  };
}
