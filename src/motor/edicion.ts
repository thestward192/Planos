import { type Caja, cajaDe } from '../dominio/geometria';
import type { Punto } from '../dominio/tipos';
import type { AlmacenVivo } from '../estado/almacen';
import type { MedidaEditable } from '../estado/medidas';
import type { SesionViva } from '../estado/sesion';
import type { Agarre } from './agarres';
import type { Ajustador } from './ajuste';
import { type Apuntado, esMouse } from './apuntado';
import { type Arrastre, crearArrastre } from './arrastre';
import type { Camaras } from './camaras';
import type { Objetos } from './objetos';
import { esEditable } from './poses';
import type { Puntero } from './puntero';
import type { Seguidor } from './seguidor';
import { enRecuadro, guardarLugares } from './soltar';
import { esDeUnControl } from './teclas';

/** Píxeles que se puede mover un clic o un toque sin que cuente como arrastre. */
const TEMBLOR = { mouse: 4, dedo: 10 };
const TOQUE_SOSTENIDO = 500;
const DOBLE_TOQUE = 400;

interface Gesto {
  /** `toque`: la cámara se encarga del movimiento y aquí solo importa si fue un clic. */
  tipo: 'pieza' | 'recuadro' | 'agarre' | 'toque';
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
  agarre?: Agarre | undefined;
}

export interface Mundo {
  lienzo: HTMLElement;
  puntero: Puntero;
  seguidor: Seguidor;
  ajustador: Ajustador;
  apuntado: Apuntado;
  camaras: Camaras;
  objetos: Objetos;
  almacen: AlmacenVivo;
  sesion: SesionViva;
  terreno: () => Caja;
  /** Algo se movió: hay que actualizar marcas y sombras. */
  alMover: () => void;
  alMenu: (donde: { x: number; y: number }) => void;
  /** Tocaron una medida del plano, para escribirla. */
  alMedida: (medida: MedidaEditable, donde: { x: number; y: number }) => void;
}

/** Seleccionar y mover piezas con mouse, dedo o lápiz. Decide qué gestos son suyos y cuáles de la cámara. */
export function crearEdicion({
  lienzo, puntero, seguidor, ajustador, apuntado, camaras, objetos, almacen, sesion, terreno, alMover, alMenu, alMedida,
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
  // Último toque, para reconocer el doble
  let previo = { id: '', hora: 0 };
  let derecho: PointerEvent | null = null;

  const enPlano = () => camaras.vista() === 'plano';
  const activa = () => esEditable(camaras.vista()) && !camaras.enTransicion();
  const estaElegida = (id: string) => sesion.getState().seleccion.includes(id);
  const bloqueada = (id: string) => objetos.movil(id)?.bloqueado ?? true;

  /** Suelta el gesto y deja todo como estaba. */
  function cancelar() {
    window.clearTimeout(sostenido);
    const habia = gesto?.moviendo ?? false;
    gesto = null;
    seguidor.quitarAyudas();
    ajustador.cancelar();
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
    if (g.agarre) ajustador.empezar(g.agarre);
    if (g.tipo !== 'pieza' || g.tocada === null) return;
    if (!estaElegida(g.tocada)) {
      sesion.getState().elegir(g.sumar ? [...sesion.getState().seleccion, g.tocada] : [g.tocada]);
    }
    const ids = [g.tocada, ...sesion.getState().seleccion.filter((id) => id !== g.tocada && !bloqueada(id))];
    g.arrastre = crearArrastre(ids.flatMap((id) => objetos.movil(id) ?? []), objetos.moviles(), terreno());
  }

  function mover(g: Gesto, e: PointerEvent) {
    const p = puntero.enSuelo(e, g.altura);
    if (!p || !g.desde) return;
    const corrido = { x: p.x - g.desde.x, z: p.z - g.desde.z };
    if (g.arrastre) seguidor.seguir(g.arrastre, corrido, e);
    if (g.agarre) {
      ajustador.mover({ punto: p, corrido, libre: e.altKey, proporcion: e.shiftKey, metrosPorPixel: puntero.metrosPorPixel(e) });
    }
    if (g.tipo === 'recuadro') {
      recuadro = cajaDe([g.desde, p]);
      alMover();
    }
  }

  function tocar({ tocada, sumar, agarre, puntero: e }: Gesto) {
    const { elegir, alternar, ponerVertice, entrar, dentro } = sesion.getState();
    const doble = previo.id === tocada && e.timeStamp - previo.hora < DOBLE_TOQUE;
    previo = { id: tocada ?? '', hora: e.timeStamp };
    ponerVertice(agarre?.t === 'vertice' ? agarre.indice : null);
    if (agarre?.t === 'vertice') return;
    const medida = sumar ? null : apuntado.medida(e);
    if (medida) {
      alMedida(medida.medida, medida);
      return;
    }
    if (agarre) return;
    if (tocada === null) {
      if (dentro !== null && apuntado.seccionEn(e) !== dentro) entrar(null);
      else if (!sumar) elegir([]);
    } else if (doble && objetos.buscarSeccion(tocada)) {
      entrar(tocada);
      const adentro = apuntado.pieza(e);
      if (adentro) elegir([adentro.id]);
    } else if (sumar) alternar(tocada);
    else elegir([tocada]);
  }

  function terminar(g: Gesto) {
    const { seleccion, dentro, elegir } = sesion.getState();
    if (g.agarre || g.arrastre) {
      gesto = null;
      seguidor.quitarAyudas();
      ajustador.guardar();
      if (g.arrastre) guardarLugares(almacen, objetos, seleccion);
      alMover();
      return;
    }
    if (recuadro) {
      const tomadas = enRecuadro(objetos, recuadro, dentro);
      elegir(g.sumar ? [...new Set([...seleccion, ...tomadas])] : tomadas);
    }
    cancelar();
  }

  lienzo.addEventListener('pointerdown', (e) => {
    if (reenviando) return;
    if (e.isPrimary) dedos.clear();
    dedos.add(e.pointerId);
    derecho = e.button === 2 ? e : null;
    if (dedos.size > 1) {
      const anterior = gesto;
      cancelar();
      if (anterior && anterior.tipo !== 'toque') pasarACamara(anterior.ultimo);
      return;
    }
    if (!activa() || seguidor.trayendo() || e.button !== 0) return;
    // Lo que se estaba escribiendo en el panel se aplica antes de cambiar la selección
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (espacio && enPlano()) return;

    const { varios } = sesion.getState();
    const agarre = apuntado.agarre(e);
    const debajo = agarre ? null : apuntado.pieza(e);
    const tocada = debajo?.id ?? null;
    const movible = tocada !== null && !bloqueada(tocada) && (enPlano() || estaElegida(tocada));
    const conRecuadro = enPlano() && (esMouse(e) || varios);
    gesto = {
      tipo: agarre ? 'agarre' : movible ? 'pieza' : conRecuadro ? 'recuadro' : 'toque',
      puntero: e, ultimo: e, tocada, agarre,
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
      lienzo.style.cursor = espacio ? 'grab' : activa() ? apuntado.cursor(e) : '';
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
    pedirMenu(apuntado.pieza(inicio ?? (e as PointerEvent))?.id ?? null, e);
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
