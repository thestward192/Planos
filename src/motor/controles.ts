import { MathUtils, type PerspectiveCamera } from 'three';
import type { Caja } from '../dominio/geometria';
import { sacarDeHuella } from '../dominio/huella';
import type { Camaras } from './camaras';
import type { Montado } from './objetos';
import { esEditable } from './poses';

export type Direccion = 'adelante' | 'atras' | 'izquierda' | 'derecha';

const METROS_POR_SEGUNDO = 2.6;
const RADIANES_POR_PIXEL = 0.0038;
/** Distancia mínima al borde del terreno. */
const ORILLA = 0.5;
const TECLAS: Record<string, Direccion> = {
  arrowup: 'adelante', arrowdown: 'atras', arrowleft: 'izquierda', arrowright: 'derecha',
  w: 'adelante', s: 'atras', a: 'izquierda', d: 'derecha',
};

/** La tecla es para un campo o, si es una flecha, para un control que se maneja con flechas. */
const esDeUnControl = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  (e.target.isContentEditable ||
    e.target.matches('input, textarea, select') ||
    (e.key.startsWith('Arrow') && e.target.matches('[role=slider], [role=radio], [role=tab], [role=menuitem]')));

/** Mirar y caminar en primera persona. Seleccionar y arrastrar piezas llega en la tarea 1.2. */
export function crearControles(
  lienzo: HTMLElement,
  camara: PerspectiveCamera,
  camaras: Camaras,
  mundo: () => { caja: Caja; montados: Montado[] },
) {
  const activas = new Set<Direccion>();
  const fin = new AbortController();
  const { signal } = fin;
  let puntero: { id: number; x: number; y: number } | null = null;

  lienzo.addEventListener('pointerdown', (e) => {
    if (esEditable(camaras.vista()) || camaras.enTransicion() || puntero || e.button !== 0) return;
    puntero = { id: e.pointerId, x: e.clientX, y: e.clientY };
    lienzo.setPointerCapture(e.pointerId);
  }, { signal });
  lienzo.addEventListener('pointermove', (e) => {
    if (puntero?.id !== e.pointerId) return;
    const { mirada } = camaras;
    mirada.giro += (e.clientX - puntero.x) * RADIANES_POR_PIXEL;
    mirada.sube = MathUtils.clamp(mirada.sube + (e.clientY - puntero.y) * RADIANES_POR_PIXEL, -1.2, 1.3);
    puntero = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  const soltar = (e: PointerEvent) => { if (puntero?.id === e.pointerId) puntero = null; };
  lienzo.addEventListener('pointerup', soltar, { signal });
  lienzo.addEventListener('pointercancel', soltar, { signal });

  window.addEventListener('keydown', (e) => {
    const direccion = TECLAS[e.key.toLowerCase()];
    if (camaras.vista() !== 'caminar' || !direccion || e.ctrlKey || e.metaKey || e.altKey || esDeUnControl(e)) return;
    activas.add(direccion);
    e.preventDefault();
  }, { signal });
  window.addEventListener('keyup', (e) => {
    const direccion = TECLAS[e.key.toLowerCase()];
    if (direccion) activas.delete(direccion);
  }, { signal });
  window.addEventListener('blur', () => { activas.clear(); }, { signal });

  const eje = (mas: Direccion, menos: Direccion) => Number(activas.has(mas)) - Number(activas.has(menos));

  return {
    /** Para botones táctiles: empezar o dejar de caminar hacia un lado. */
    caminarHacia(direccion: Direccion, activo: boolean) {
      if (activo) activas.add(direccion);
      else activas.delete(direccion);
    },
    actualizar(dt: number) {
      if (camaras.vista() !== 'caminar' || camaras.enTransicion()) return;
      const avanza = eje('adelante', 'atras');
      const lado = eje('derecha', 'izquierda');
      if (!avanza && !lado) return;
      const paso = (METROS_POR_SEGUNDO * dt) / Math.hypot(avanza, lado);
      const [sen, cos] = [Math.sin(camaras.mirada.giro), Math.cos(camaras.mirada.giro)];
      const { caja, montados } = mundo();
      let p = {
        x: MathUtils.clamp(camara.position.x + (cos * lado - sen * avanza) * paso, caja.minX + ORILLA, caja.maxX - ORILLA),
        z: MathUtils.clamp(camara.position.z - (cos * avanza + sen * lado) * paso, caja.minZ + ORILLA, caja.maxZ - ORILLA),
      };
      for (const { def, pieza, lugar } of montados) {
        p = sacarDeHuella(p, (def.choque ?? def.huella)(pieza), lugar);
      }
      camara.position.x = p.x;
      camara.position.z = p.z;
    },
    soltarTodo: () => { activas.clear(); puntero = null; },
    liberar: () => { fin.abort(); },
  };
}
