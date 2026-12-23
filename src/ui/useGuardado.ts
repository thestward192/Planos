import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import type { Evento } from '../estado/evento';
import { crearGuardado } from '../estado/guardado';
import { abrir, crearCopia, guardar, ponerMiniatura, vigilarRevision } from '../estado/proyectos';
import { borrarRescate, ponerRescate } from '../estado/rescate';
import type { Motor } from '../motor/motor';
import { textos } from '../textos/es';
import { mostrarAviso } from './base/avisoActual';
import { irALista, irAProyecto } from './ruta';

const t = textos.guardado;
/** Cada cuánto se rehace la miniatura mientras se trabaja; al salir se hace siempre. */
const ENTRE_MINIATURAS = 30_000;
/** En las pruebas el motor está detenido y dibujar de más cambia los tiempos. */
const quieto = new URLSearchParams(window.location.search).has('quieto');

/** Autoguardado del evento abierto, y qué hacer si algo lo impide. */
export function useGuardado({ almacen }: Evento, revision: number, motor: Motor | null) {
  const motorActual = useRef(motor);
  useEffect(() => { motorActual.current = motor; }, [motor]);
  const [{ guardado, fotografiar }] = useState(() => {
    let ultima = 0;
    const { id } = almacen.getState().documento;
    const fotografiar = async (obligada: boolean) => {
      if (!motorActual.current || (!obligada && (quieto || Date.now() - ultima < ENTRE_MINIATURAS))) return;
      ultima = Date.now();
      try {
        await ponerMiniatura(id, motorActual.current.miniatura(obligada));
      } catch (error) {
        console.warn(error); // Sin miniatura el proyecto sirve igual
      }
    };
    return {
      fotografiar,
      guardado: crearGuardado({
        almacen, revision,
        deposito: {
          guardar, ponerRescate, borrarRescate, vigilar: vigilarRevision,
          leer: async (proyecto) => {
            const r = await abrir(proyecto, textos.proyectos.recuperado);
            return r.estado === 'listo' ? r : null;
          },
          copiar: (documento) => crearCopia(documento, textos.proyectos.misCambios(documento.nombre)),
        },
        alGuardar: () => { void fotografiar(false); },
        alActualizar: () => { mostrarAviso(t.actualizado); },
      }),
    };
  });
  const estado = useStore(guardado.estado, (s) => s.estado);
  /** `null`: la que corresponda según el estado. */
  const [pregunta, setPregunta] = useState<boolean | null>(null);
  const conflicto = estado === 'cambio' || estado === 'eliminado';

  useEffect(() => guardado.conectar(), [guardado]);
  useEffect(() => {
    const alOcultar = () => { if (document.visibilityState === 'hidden') void guardado.guardarYa(); };
    document.addEventListener('visibilitychange', alOcultar);
    window.addEventListener('pagehide', guardado.rescatar);
    return () => {
      document.removeEventListener('visibilitychange', alOcultar);
      window.removeEventListener('pagehide', guardado.rescatar);
    };
  }, [guardado]);

  return {
    estado,
    preguntando: pregunta ?? conflicto,
    preguntar: () => { setPregunta(true); },
    dejarDePreguntar: () => { setPregunta(false); },
    async salir() {
      if (await guardado.guardarYa() === 'guardado') {
        await fotografiar(true);
        irALista();
      } else setPregunta(true);
    },
    async abrirLoNuevo() {
      if (await guardado.abrirLoNuevo()) setPregunta(null);
      else mostrarAviso(t.noSeAbrio);
    },
    async guardarCopia() {
      const documento = almacen.getState().documento;
      const id = await crearCopia(documento, textos.proyectos.misCambios(documento.nombre));
      guardado.descartar();
      irAProyecto(id);
    },
    salirSinGuardar() {
      guardado.descartar();
      irALista();
    },
  };
}

export type GuardadoEnPantalla = ReturnType<typeof useGuardado>;
