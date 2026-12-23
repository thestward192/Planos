import { useEffect, useRef, useState } from 'react';
import type { Evento } from '../estado/evento';
import type { Motor } from '../motor/motor';
import { textos } from '../textos/es';
import type { MedidaTocada } from './MedidaEnPlano';

interface Props {
  evento: Evento;
  /** Pidieron el menú de lo seleccionado, en píxeles de la ventana. */
  alMenu: (donde: { x: number; y: number }) => void;
  alMedida: (tocada: MedidaTocada) => void;
  alAbrir: (motor: Motor | null) => void;
}

/** `?quieto` detiene el bucle para que las capturas salgan siempre iguales. */
const quieto = new URLSearchParams(window.location.search).has('quieto');

/** Área del plano y del 3D. El motor se carga aparte para que la interfaz aparezca primero. */
export function Escena({ evento, alAbrir, alMenu, alMedida }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');

  useEffect(() => {
    let motor: Motor | null = null;
    let cerrada = false;
    const { almacen, sesion } = evento;
    import('../motor/motor')
      .then(({ crearMotor }) => {
        if (cerrada || !area.current) return;
        motor = crearMotor(area.current, {
          almacen, sesion, alMenu, alMedida: (medida, { x, y }) => { alMedida({ medida, x, y }); },
        });
        if (!quieto) motor.iniciar();
        if (import.meta.env.DEV) Object.assign(window, { prueba: { motor, almacen, sesion } });
        setEstado('listo');
        alAbrir(motor);
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cerrada) setEstado('error');
      });
    return () => {
      cerrada = true;
      alAbrir(null);
      motor?.liberar();
    };
  }, [evento, alAbrir, alMenu, alMedida]);

  return (
    <section className="absolute inset-0" aria-label={textos.escena.descripcion}>
      <div ref={area} className="absolute inset-0" />
      {estado !== 'listo' && (
        <p role="status" className="absolute inset-0 grid place-items-center p-4 text-center">
          {estado === 'error' ? textos.escena.error : textos.escena.cargando}
        </p>
      )}
    </section>
  );
}
