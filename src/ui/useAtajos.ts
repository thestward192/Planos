import { useEffect } from 'react';
import type { Evento } from '../estado/evento';
import { esDeUnControl } from '../motor/teclas';
import { eliminarSeleccion, quitarEsquina } from './acciones';

const PASO = 0.25;
const PASO_GRANDE = 1;
const GIRO = 15;
/** Como se ve en el plano: arriba es el fondo del terreno. */
const FLECHAS: Record<string, [x: number, z: number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

/**
 * Teclado del editor, según docs/UI_ESTILO.md. `editable` es falso al caminar y sentarse:
 * ahí las flechas son para moverse y solo queda deshacer y rehacer.
 */
export function useAtajos(evento: Evento, editable: boolean) {
  useEffect(() => {
    const { almacen, sesion, comandos } = evento;

    /** Devuelve si la tecla hizo algo. */
    function conControl(tecla: string, conShift: boolean): boolean {
      const { deshacer, rehacer } = almacen.getState();
      if (tecla === 'z') (conShift ? rehacer : deshacer)();
      else if (tecla === 'y') rehacer();
      else if (tecla === 'a' && editable) comandos.todas();
      else if (tecla === 'd' && editable) comandos.duplicar();
      else return false;
      return true;
    }

    function sola(e: KeyboardEvent, tecla: string): boolean {
      if (!editable) return false;
      const { seleccion, terreno, vertice, dentro, ponerTerreno, elegir } = sesion.getState();
      const borra = e.key === 'Delete' || e.key === 'Backspace';
      if (borra && vertice !== null) {
        quitarEsquina(evento);
        return true;
      }
      if (terreno && e.key === 'Escape') {
        ponerTerreno(null);
        return true;
      }
      if (dentro !== null && e.key === 'Escape') {
        // Primero suelta la mesa; después sale a la sección
        elegir(seleccion.length > 0 ? [] : [dentro]);
        return true;
      }
      if (seleccion.length === 0) return false;
      const flecha = FLECHAS[e.key];
      if (flecha) {
        const metros = e.shiftKey ? PASO_GRANDE : PASO;
        // Mantener la flecha apretada es un solo paso de deshacer
        comandos.mover(flecha[0] * metros, flecha[1] * metros, { grupo: 'flechas' });
      } else if (borra) eliminarSeleccion(evento);
      else if (e.key === 'Escape') sesion.getState().elegir([]);
      else if (e.repeat) return false;
      else if (tecla === 'd') comandos.duplicar();
      else if (tecla === 'r') comandos.girar(e.shiftKey ? -GIRO : GIRO);
      else return false;
      return true;
    }

    const alTeclear = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || esDeUnControl(e)) return;
      const tecla = e.key.toLowerCase();
      const hizo = e.ctrlKey || e.metaKey ? conControl(tecla, e.shiftKey) : sola(e, tecla);
      if (hizo) e.preventDefault();
    };
    const alSoltar = (e: KeyboardEvent) => {
      if (FLECHAS[e.key]) almacen.getState().cerrarGrupo();
    };
    window.addEventListener('keydown', alTeclear);
    window.addEventListener('keyup', alSoltar);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      window.removeEventListener('keyup', alSoltar);
    };
  }, [evento, editable]);
}
