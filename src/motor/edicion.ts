import { aSuPadre, type Caja, cajaDe } from '../dominio/geometria';
import { bordeDeHuella } from '../dominio/huella';
import { chocanCajas } from '../dominio/problemas';
import type { Punto } from '../dominio/tipos';
import type { AlmacenVivo } from '../estado/almacen';
import type { SesionViva } from '../estado/sesion';
import { type Arrastre, crearArrastre } from './arrastre';
import type { Camaras } from './camaras';
import type { Objetos } from './objetos';
import { esEditable } from './poses';
import type { Puntero } from './puntero';
import type { Seguidor } from './seguidor';
import { esDeUnControl } from './teclas';

/** Píxeles que se puede mover un clic o un toque sin que cuente como arrastre. */
const TEMBLOR = { mouse: 4, dedo: 10 };
const MARGEN_DEDO = 12;
const TOQUE_SOSTENIDO = 500;

interface Gesto {
  /** `toque`: la cámara se encarga del movimiento y aquí solo importa si fue un clic. */
  tipo: 'pieza' | 'recuadro' | 'toque';
  puntero: PointerEvent;
  /** Último lugar del puntero. */
  ultimo: PointerEvent;
  tocada: string | null;
  sumar: boolean;
  /** Dónde se agarró, en el terreno. */
  desde: Punto | null;
  altura: number;
  moviendo: boolean;
  arrastre?: Arrastre;
}

export interface Mundo {
  lienzo: HTMLElement;
  puntero: Puntero;
  seguidor: Seguidor;
  camaras: Camaras;
  objetos: Objetos;
  almacen: AlmacenVivo;
  sesion: SesionViva;
  terreno: () => Caja;
  /** Algo se movió: hay que actualizar marcas y sombras. */
  alMover: () => void;
  alMenu: (donde: { x: number; y: number }) => void;
}

const esMouse = (e: PointerEvent) => e.pointerType === 'mouse';

/** Seleccionar y mover piezas con mouse, dedo o lápiz. Decide qué gestos son suyos y cuáles de la cámara. */
export function crearEdicion({
  lienzo, puntero, seguidor, camaras, objetos, almacen, sesion, terreno, alMover, alMenu,
}: Mundo) {
  const fin = new AbortController();
  const { signal } = fin;
  const antes = { signal, capture: true };
  const dedos = new Set<number>();
  let gesto: Gesto | null = null;
  let recuadro: Caja | null = null;
  let espacio = false;
  let reenviando = false;
  let sostenido = 0;
  let derecho: PointerEvent | null = null;

  const enPlano = () => camaras.vista() === 'plano';
  const activa = () => esEditable(camaras.vista()) && !camaras.enTransicion();
  const estaElegida = (id: string) => sesion.getState().seleccion.includes(id);
  const bloqueada = (id: string) => objetos.buscar(id)?.pieza.bloqueado ?? true;

  function buscarPieza(e: PointerEvent): { id: string; altura: number } | null {
    if (!enPlano()) {
      const r = puntero.piezaEn3D(e, objetos.lista());
      return r && { id: r.montado.pieza.id, altura: r.altura };
    }
    const margen = esMouse(e) ? 0 : MARGEN_DEDO * puntero.metrosPorPixel(e);
    const m = puntero.piezaEnPlano(e, objetos.lista(), margen);
    return m && { id: m.pieza.id, altura: 0 };
  }

  /** Suelta el gesto y deja todo como estaba. */
  function cancelar() {
    window.clearTimeout(sostenido);
    const habia = gesto?.moviendo ?? false;
    gesto = null;
    seguidor.quitarAyudas();
    recuadro = null;
    if (!habia) return;
    objetos.sincronizar(almacen.getState().documento);
    alMover();
  }

  function pedirMenu(id: string | null, e: PointerEvent | MouseEvent) {
    if (id === null) return;
    if (!estaElegida(id)) sesion.getState().elegir([id]);
    alMenu({ x: e.clientX, y: e.clientY });
  }

  /** El primer dedo era nuestro y llegó otro: la cámara recibe los dos para mover y acercar el plano. */
  function pasarACamara(e: PointerEvent) {
    reenviando = true;
    lienzo.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary,
      clientX: e.clientX, clientY: e.clientY, button: 0, buttons: 1, bubbles: true,
    }));
    reenviando = false;
  }

  function empezarArrastre(g: Gesto) {
    if (g.tipo !== 'pieza' || g.tocada === null) return;
    if (!estaElegida(g.tocada)) {
      sesion.getState().elegir(g.sumar ? [...sesion.getState().seleccion, g.tocada] : [g.tocada]);
    }
    const ids = [g.tocada, ...sesion.getState().seleccion.filter((id) => id !== g.tocada && !bloqueada(id))];
    g.arrastre = crearArrastre(ids.flatMap((id) => objetos.buscar(id) ?? []), objetos.lista(), terreno());
  }

  function mover(g: Gesto, e: PointerEvent) {
    const p = puntero.enSuelo(e, g.altura);
    if (!p || !g.desde) return;
    if (g.arrastre) seguidor.seguir(g.arrastre, { x: p.x - g.desde.x, z: p.z - g.desde.z }, e);
    if (g.tipo === 'recuadro') {
      recuadro = cajaDe([g.desde, p]);
      alMover();
    }
  }

  function tocar({ tocada, sumar }: Gesto) {
    const { elegir, alternar } = sesion.getState();
    if (tocada === null) {
      if (!sumar) elegir([]);
    } else if (sumar) alternar(tocada);
    else elegir([tocada]);
  }

  function terminar(g: Gesto) {
    const { documento, mover: guardar } = almacen.getState();
    if (g.arrastre) {
      const movidas = objetos.lista().filter((m) => estaElegida(m.pieza.id) && !m.pieza.bloqueado);
      gesto = null;
      seguidor.quitarAyudas();
      guardar(movidas.map(({ pieza, lugar }) => ({ id: pieza.id, ...aSuPadre(documento.objetos, pieza.id, lugar) })));
      alMover();
      return;
    }
    if (recuadro) {
      const zona = recuadro;
      const dentro = objetos.lista()
        .filter((m) => !m.pieza.bloqueado && chocanCajas(zona, cajaDe(bordeDeHuella(m.def.huella(m.pieza), m.lugar))))
        .map((m) => m.pieza.id);
      sesion.getState().elegir(g.sumar ? [...new Set([...sesion.getState().seleccion, ...dentro])] : dentro);
    }
    cancelar();
  }

  lienzo.addEventListener('pointerdown', (e) => {
    if (reenviando) return;
    if (e.isPrimary) dedos.clear();
    dedos.add(e.pointerId);
    derecho = e.button === 2 ? e : null;
    if (dedos.size > 1) {
      const previo = gesto;
      cancelar();
      if (previo && previo.tipo !== 'toque') pasarACamara(previo.ultimo);
      return;
    }
    if (!activa() || seguidor.trayendo() || e.button !== 0) return;
    // Lo que se estaba escribiendo en el panel se aplica antes de cambiar la selección
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (espacio && enPlano()) return;

    const { varios } = sesion.getState();
    const debajo = buscarPieza(e);
    const tocada = debajo?.id ?? null;
    const movible = tocada !== null && !bloqueada(tocada) && (enPlano() || estaElegida(tocada));
    const conRecuadro = enPlano() && (esMouse(e) || varios);
    gesto = {
      tipo: movible ? 'pieza' : conRecuadro ? 'recuadro' : 'toque',
      puntero: e, ultimo: e, tocada,
      sumar: varios || e.shiftKey || e.ctrlKey || e.metaKey,
      altura: debajo?.altura ?? 0,
      desde: puntero.enSuelo(e, debajo?.altura),
      moviendo: false,
    };
    if (gesto.tipo !== 'toque') {
      e.stopImmediatePropagation();
      lienzo.setPointerCapture(e.pointerId);
    }
    if (!esMouse(e) && tocada !== null) {
      const g = gesto;
      sostenido = window.setTimeout(() => {
        // Si el equipo se trabó, aquí llegan antes los movimientos que el dedo ya hizo
        requestAnimationFrame(() => {
          if (gesto !== g || g.moviendo) return;
          cancelar();
          pedirMenu(tocada, e);
        });
      }, TOQUE_SOSTENIDO);
    }
  }, antes);

  lienzo.addEventListener('pointermove', (e) => {
    if (!gesto) {
      if (!esMouse(e) || dedos.size > 0) return;
      const m = activa() && enPlano() && !espacio ? puntero.piezaEnPlano(e, objetos.lista()) : null;
      lienzo.style.cursor = espacio ? 'grab' : m ? (m.pieza.bloqueado ? 'pointer' : 'move') : '';
      return;
    }
    if (gesto.puntero.pointerId !== e.pointerId) return;
    gesto.ultimo = e;
    if (!gesto.moviendo) {
      const { clientX, clientY } = gesto.puntero;
      const lejos = Math.hypot(e.clientX - clientX, e.clientY - clientY);
      if (lejos < (esMouse(e) ? TEMBLOR.mouse : TEMBLOR.dedo)) return;
      window.clearTimeout(sostenido);
      gesto.moviendo = true;
      empezarArrastre(gesto);
    }
    mover(gesto, e);
  }, antes);

  lienzo.addEventListener('pointerup', (e) => {
    dedos.delete(e.pointerId);
    if (gesto?.puntero.pointerId !== e.pointerId) return;
    window.clearTimeout(sostenido);
    const g = gesto;
    if (g.moviendo) {
      terminar(g);
    } else {
      gesto = null;
      tocar(g);
    }
  }, antes);
  lienzo.addEventListener('pointercancel', (e) => {
    dedos.delete(e.pointerId);
    if (gesto?.puntero.pointerId === e.pointerId) cancelar();
  }, antes);

  lienzo.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const inicio = derecho;
    // Con el dedo ya lo resuelve el toque sostenido; con el botón derecho también se mueve la cámara
    if (!activa() || (e as PointerEvent).pointerType === 'touch') return;
    if (inicio && Math.hypot(e.clientX - inicio.clientX, e.clientY - inicio.clientY) > TEMBLOR.mouse) return;
    cancelar();
    pedirMenu(buscarPieza(inicio ?? (e as PointerEvent))?.id ?? null, e);
  }, antes);

  window.addEventListener('keydown', (e) => {
    const enCurso = gesto?.moviendo === true;
    if (e.key === 'Escape' && enCurso) {
      e.stopImmediatePropagation();
      cancelar();
    } else if (e.key === 'Alt' && (enCurso || seguidor.trayendo())) {
      e.preventDefault(); // si no, el navegador abre su menú al soltar Alt
    } else if (e.key === ' ' && activa() && !esDeUnControl(e)) {
      e.preventDefault();
      espacio = true;
      lienzo.style.cursor = 'grab';
    }
  }, antes);
  window.addEventListener('keyup', (e) => {
    if (e.key !== ' ') return;
    espacio = false;
    lienzo.style.cursor = '';
  }, antes);
  window.addEventListener('blur', () => {
    espacio = false;
    cancelar();
  }, { signal });

  return {
    recuadro: () => recuadro,
    cancelar,
    liberar() {
      window.clearTimeout(sostenido);
      fin.abort();
    },
  };
}
