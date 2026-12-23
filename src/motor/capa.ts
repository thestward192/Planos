import { type Camera, Vector3 } from 'three';
import type { Punto } from '../dominio/tipos';
import type { Cota } from './cotas';

const SVG = 'http://www.w3.org/2000/svg';
const ALTURA = 0.05;
const crearSvg = <K extends keyof SVGElementTagNameMap>(tipo: K, clase: string) => {
  const e = document.createElementNS(SVG, tipo);
  e.setAttribute('class', clase);
  return e;
};

/** Línea o figura cerrada sobre el piso. Su aspecto depende de la clase, en src/estilos.css. */
export interface Figura {
  clase: 'seleccion-borde' | 'seleccion' | 'problema' | 'guia' | 'recuadro';
  puntos: Punto[];
}

/**
 * Capa encima del lienzo: medidas del plano y contorno de lo seleccionado.
 * Las líneas son SVG y las etiquetas HTML, para que se vean nítidas a cualquier acercamiento.
 * Los estilos están en src/estilos.css.
 */
export function crearCapa(contenedor: HTMLElement) {
  const raiz = document.createElement('div');
  raiz.className = 'capa-plano';
  raiz.setAttribute('aria-hidden', 'true');
  const svg = crearSvg('svg', '');
  const grupoCotas = crearSvg('g', '');
  const grupoFiguras = crearSvg('g', '');
  svg.append(grupoCotas, grupoFiguras);
  const etiquetas = document.createElement('div');
  raiz.append(svg, etiquetas);
  contenedor.append(raiz);

  let cotas: { cota: Cota; linea: SVGLineElement | null; etiqueta: HTMLElement }[] = [];
  let figuras: { puntos: Punto[]; dibujo: SVGPolygonElement }[] = [];
  const v = new Vector3();

  function dibujarFiguras(aPantalla: (p: Punto) => [number, number] | null) {
    for (const { puntos, dibujo } of figuras) {
      const enPantalla = puntos.map(aPantalla);
      // Si una parte queda detrás de la cámara, no hay figura que dibujar
      dibujo.setAttribute('points', enPantalla.includes(null) ? '' : enPantalla.map((p) => p?.join(',')).join(' '));
    }
  }

  return {
    ponerCotas(nuevas: Cota[]) {
      cotas = nuevas.map((cota) => {
        const etiqueta = document.createElement('span');
        etiqueta.textContent = cota.texto;
        if (cota.destacada) etiqueta.className = 'destacada';
        return { cota, linea: cota.linea ? crearSvg('line', 'cota') : null, etiqueta };
      });
      grupoCotas.replaceChildren(...cotas.flatMap((c) => c.linea ?? []));
      etiquetas.replaceChildren(...cotas.map((c) => c.etiqueta));
    },
    ponerFiguras(nuevas: Figura[]) {
      figuras = nuevas.map(({ clase, puntos }) => ({ puntos, dibujo: crearSvg('polygon', clase) }));
      grupoFiguras.replaceChildren(...figuras.map((f) => f.dibujo));
    },
    actualizar(camara: Camera, ancho: number, alto: number, plano: number, conSeleccion: boolean) {
      const aPantalla = (p: Punto): [number, number] | null => {
        v.set(p.x, ALTURA, p.z).project(camara);
        return v.z > 1 ? null : [((v.x + 1) / 2) * ancho, ((1 - v.y) / 2) * alto];
      };
      dibujarFiguras(conSeleccion ? aPantalla : () => null);
      const verEtiquetas = plano > 0.95;
      grupoCotas.style.display = plano > 0.05 ? '' : 'none';
      grupoCotas.style.opacity = String(plano);
      etiquetas.style.visibility = verEtiquetas ? 'visible' : 'hidden';
      if (plano <= 0.05) return;
      for (const { cota, linea, etiqueta } of cotas) {
        const [a, b] = cota.linea?.map(aPantalla) ?? [];
        if (linea && a && b) {
          linea.setAttribute('x1', String(a[0]));
          linea.setAttribute('y1', String(a[1]));
          linea.setAttribute('x2', String(b[0]));
          linea.setAttribute('y2', String(b[1]));
        }
        const c = verEtiquetas ? aPantalla(cota.centro) : null;
        if (c) etiqueta.style.transform = `translate(${String(c[0])}px,${String(c[1])}px) translate(-50%,-50%)`;
      }
    },
    liberar: () => { raiz.remove(); },
  };
}
