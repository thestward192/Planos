import { type Camera, Vector3 } from 'three';
import type { Punto } from '../dominio/tipos';
import type { MedidaEditable } from '../estado/medidas';
import type { Agarre, Control } from './agarres';
import type { Cota } from './cotas';
import type { EnPantalla } from './puntero';

const SVG = 'http://www.w3.org/2000/svg';
const ALTURA = 0.05;
/** Píxeles entre un punto de control y el centro de su pieza, para que siempre quede de dónde moverla. */
const LEJOS_DEL_CENTRO = 26;
/** Un lado más corto que esto, en píxeles, no lleva punto en el medio. */
const LADO_CORTO = 48;
const RADIO = 6;
const crearSvg = <K extends keyof SVGElementTagNameMap>(tipo: K, clase: string) => {
  const e = document.createElementNS(SVG, tipo);
  e.setAttribute('class', clase);
  return e;
};

function ponerLinea(linea: SVGLineElement, a: [number, number], b: [number, number]) {
  linea.setAttribute('x1', String(a[0]));
  linea.setAttribute('y1', String(a[1]));
  linea.setAttribute('x2', String(b[0]));
  linea.setAttribute('y2', String(b[1]));
}

/** Lo que mide una etiqueta, sin preguntarle al navegador en cada cuadro. */
const anchoDe = (texto: string) => texto.length * 7.5 + 16;

/** El texto que entra en esos píxeles, o nada. */
const queEntre = ({ texto, corto = '' }: Cota, pixeles: number) =>
  [texto, corto].find((t) => anchoDe(t) <= pixeles) ?? '';

/** Línea o figura cerrada sobre el piso. Su aspecto depende de la clase, en src/estilos.css. */
export interface Figura {
  clase: 'seleccion-borde' | 'seleccion' | 'problema' | 'guia' | 'recuadro' | 'dentro';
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
  const grupoControles = crearSvg('g', '');
  svg.append(grupoCotas, grupoFiguras, grupoControles);
  const etiquetas = document.createElement('div');
  raiz.append(svg, etiquetas);
  contenedor.append(raiz);

  let cotas: { cota: Cota; linea: SVGLineElement | null; etiqueta: HTMLElement }[] = [];
  let figuras: { puntos: Punto[]; dibujo: SVGPolygonElement }[] = [];
  let controles: { control: Control; dibujo: SVGCircleElement; brazo: SVGLineElement | null; en: [number, number] | null }[] = [];
  const v = new Vector3();

  function dibujarFiguras(aPantalla: (p: Punto) => [number, number] | null) {
    for (const { puntos, dibujo } of figuras) {
      const enPantalla = puntos.map(aPantalla);
      // Si una parte queda detrás de la cámara, no hay figura que dibujar
      dibujo.setAttribute('points', enPantalla.includes(null) ? '' : enPantalla.map((p) => p?.join(',')).join(' '));
    }
  }

  type APantalla = (p: Punto) => [number, number] | null;

  /** Lugar en pantalla de un punto de control, o null si no se dibuja. */
  function lugarDe({ punto, centro, aparte = 0, lado }: Control, aPantalla: APantalla): [number, number] | null {
    const [p, c] = [aPantalla(punto), centro ? aPantalla(centro) : null];
    const [a, b] = lado?.map(aPantalla) ?? [];
    if (!p || (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < LADO_CORTO)) return null;
    if (!c) return p;
    const [dx, dy] = [p[0] - c[0], p[1] - c[1]];
    const lejos = Math.hypot(dx, dy) || 1;
    const k = Math.max(lejos + aparte, LEJOS_DEL_CENTRO) / lejos;
    return [c[0] + dx * k, c[1] + dy * k];
  }

  function dibujarControles(aPantalla: APantalla) {
    for (const c of controles) {
      c.en = lugarDe(c.control, aPantalla);
      c.dibujo.style.display = c.en ? '' : 'none';
      if (!c.en) continue;
      c.dibujo.setAttribute('cx', String(c.en[0]));
      c.dibujo.setAttribute('cy', String(c.en[1]));
      const base = c.brazo && aPantalla(c.control.punto);
      if (!c.brazo || !base) continue;
      ponerLinea(c.brazo, base, c.en);
    }
  }

  const relativo = ({ clientX, clientY }: EnPantalla) => {
    const { left, top } = raiz.getBoundingClientRect();
    return [clientX - left, clientY - top] as const;
  };

  return {
    ponerControles(nuevos: Control[]) {
      controles = nuevos.map((control) => {
        const dibujo = crearSvg('circle', control.clase);
        dibujo.setAttribute('r', String(control.agarre.t === 'medio' ? RADIO - 1.5 : RADIO));
        return { control, dibujo, brazo: control.agarre.t === 'giro' ? crearSvg('line', 'guia') : null, en: null };
      });
      grupoControles.replaceChildren(...controles.flatMap((c) => [c.brazo ?? [], c.dibujo].flat()));
    },
    /** Punto de control bajo el puntero, a menos de `radio` píxeles. */
    controlEn(donde: EnPantalla, radio: number): { agarre: Agarre; lejos: number } | null {
      if (grupoControles.style.display === 'none') return null;
      const [x, y] = relativo(donde);
      let mejor: { agarre: Agarre; lejos: number } | null = null;
      for (const { control, en } of controles) {
        const lejos = en ? Math.hypot(en[0] - x, en[1] - y) : Infinity;
        if (lejos <= (mejor?.lejos ?? radio)) mejor = { agarre: control.agarre, lejos };
      }
      return mejor;
    },
    /** Medida que se puede escribir bajo el puntero, con el centro de su etiqueta en la ventana. */
    medidaEn({ clientX: x, clientY: y }: EnPantalla, margen: number): { medida: MedidaEditable; x: number; y: number } | null {
      if (etiquetas.style.visibility === 'hidden') return null;
      for (const { cota, etiqueta } of cotas.toReversed()) {
        if (!cota.editar) continue;
        const r = etiqueta.getBoundingClientRect();
        if (x < r.left - margen || x > r.right + margen || y < r.top - margen || y > r.bottom + margen) continue;
        return { medida: cota.editar, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      }
      return null;
    },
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
      grupoControles.style.display = conSeleccion && verEtiquetas ? '' : 'none';
      if (conSeleccion && verEtiquetas) dibujarControles(aPantalla);
      grupoCotas.style.display = plano > 0.05 ? '' : 'none';
      grupoCotas.style.opacity = String(plano);
      etiquetas.style.visibility = verEtiquetas ? 'visible' : 'hidden';
      if (plano <= 0.05) return;
      for (const { cota, linea, etiqueta } of cotas) {
        const [a, b] = cota.linea?.map(aPantalla) ?? [];
        if (linea && a && b) ponerLinea(linea, a, b);
        const c = verEtiquetas ? aPantalla(cota.centro) : null;
        if (cota.cabe !== undefined && c) {
          const orilla = aPantalla({ x: cota.centro.x + cota.cabe, z: cota.centro.z });
          const texto = queEntre(cota, orilla ? Math.hypot(orilla[0] - c[0], orilla[1] - c[1]) : 0);
          if (etiqueta.textContent !== texto) etiqueta.textContent = texto;
          etiqueta.style.display = texto ? '' : 'none';
        }
        if (c) etiqueta.style.transform = `translate(${String(c[0])}px,${String(c[1])}px) translate(-50%,-50%)`;
      }
    },
    liberar: () => { raiz.remove(); },
  };
}

export type Capa = ReturnType<typeof crearCapa>;
