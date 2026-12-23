import { useState } from 'react';
import { useStore } from 'zustand';
import { almacenDeEjemplo } from '../estado/ejemplo';
import type { Direccion } from '../motor/controles';
import type { Motor } from '../motor/motor';
import type { Vista } from '../motor/poses';
import { textos } from '../textos/es';
import { Escena } from './Escena';

const VISTAS: Vista[] = ['plano', 'tres', 'caminar', 'sentarse'];
const FLECHAS: [Direccion, string][] = [
  ['izquierda', '←'],
  ['adelante', '↑'],
  ['atras', '↓'],
  ['derecha', '→'],
];
const GRUPO = 'flex rounded-xl bg-(--tarjeta) p-1';
const BOTON = 'min-h-11 min-w-11 rounded-lg px-3 aria-pressed:bg-relleno aria-pressed:font-semibold';

/** Controles provisionales: los definitivos llegan en la tarea 1.1, con src/ui/base. */
export default function Editor() {
  const [almacen] = useState(almacenDeEjemplo);
  const [motor, setMotor] = useState<Motor | null>(null);
  const [vista, setVista] = useState<Vista>('tres');
  const ambiente = useStore(almacen, (s) => s.documento.ambiente);
  const deDia = ambiente.hora > 6 && ambiente.hora < 18;

  const irA = (nueva: Vista) => {
    setVista(nueva);
    motor?.irA(nueva);
  };
  const cambiarHora = () => {
    almacen.getState().cambiarDocumento({ ambiente: { ...ambiente, hora: deDia ? 21 : 12 } });
  };

  return (
    <main className="relative h-dvh overflow-hidden">
      <Escena almacen={almacen} alAbrir={setMotor} />
      {motor && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-wrap justify-center gap-2 px-4 *:pointer-events-auto">
          <div role="group" aria-label={textos.vistas.titulo} className={GRUPO}>
            {VISTAS.map((v) => (
              <button key={v} type="button" className={BOTON} aria-pressed={v === vista} onClick={() => { irA(v); }}>
                {textos.vistas[v]}
              </button>
            ))}
          </div>
          <div className={GRUPO}>
            <button type="button" className={BOTON} onClick={cambiarHora}>
              {deDia ? textos.vistas.deNoche : textos.vistas.deDia}
            </button>
            {vista === 'sentarse' && (
              <button type="button" className={BOTON} onClick={motor.otraSilla}>
                {textos.vistas.otraSilla}
              </button>
            )}
          </div>
          {vista === 'caminar' && (
            <div role="group" aria-label={textos.caminar.titulo} className={GRUPO}>
              {FLECHAS.map(([direccion, flecha]) => {
                const parar = () => { motor.caminarHacia(direccion, false); };
                return (
                  <button
                    key={direccion}
                    type="button"
                    className={`${BOTON} touch-none select-none`}
                    aria-label={textos.caminar[direccion]}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      motor.caminarHacia(direccion, true);
                    }}
                    onPointerUp={parar}
                    onPointerCancel={parar}
                    onLostPointerCapture={parar}
                    onContextMenu={(e) => { e.preventDefault(); }}
                  >
                    {flecha}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
