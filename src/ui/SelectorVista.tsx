import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, type LucideIcon, Moon, Sun } from 'lucide-react';
import { useStore } from 'zustand';
import type { AlmacenVivo } from '../estado/almacen';
import type { Direccion } from '../motor/controles';
import type { Motor } from '../motor/motor';
import type { Vista } from '../motor/poses';
import { textos } from '../textos/es';
import { BotonIcono } from './base/Boton';
import { Segmentado } from './base/Segmentado';

const t = textos.vistas;
const VISTAS = (['plano', 'tres', 'caminar', 'sentarse'] as const).map((valor) => ({ valor, texto: t[valor] }));
const FLECHAS: [Direccion, LucideIcon][] = [
  ['izquierda', ArrowLeft],
  ['adelante', ArrowUp],
  ['atras', ArrowDown],
  ['derecha', ArrowRight],
];
const BARRA = 'material pointer-events-auto flex rounded-2xl p-1';

interface Props {
  almacen: AlmacenVivo;
  motor: Motor;
  vista: Vista;
  alCambiar: (vista: Vista) => void;
}

/** Barras que flotan abajo, sobre el plano o el 3D. */
export function SelectorVista({ almacen, motor, vista, alCambiar }: Props) {
  const ambiente = useStore(almacen, (s) => s.documento.ambiente);
  const deDia = ambiente.hora > 6 && ambiente.hora < 18;

  return (
    <div className="flex flex-wrap items-end justify-center gap-2 px-4">
      {vista === 'caminar' && (
        <div role="group" aria-label={textos.caminar.titulo} className={BARRA}>
          {FLECHAS.map(([direccion, icono]) => {
            const parar = () => { motor.caminarHacia(direccion, false); };
            return (
              <BotonIcono
                key={direccion}
                icono={icono}
                nombre={textos.caminar[direccion]}
                className="touch-none select-none"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  motor.caminarHacia(direccion, true);
                }}
                onPointerUp={parar}
                onPointerCancel={parar}
                onLostPointerCapture={parar}
                onContextMenu={(e) => { e.preventDefault(); }}
              />
            );
          })}
        </div>
      )}
      {vista === 'sentarse' && (
        <div className={BARRA}>
          <button type="button" className="min-h-11 rounded-xl px-4" onClick={motor.otraSilla}>{t.otraSilla}</button>
        </div>
      )}
      <div
        className={BARRA}
        onClick={(e) => {
          // Con mouse o dedo, el foco no se queda aquí: las flechas del teclado son para caminar.
          if (e.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }}
      >
        <Segmentado nombre={t.titulo} opciones={VISTAS} valor={vista} alCambiar={alCambiar} className="bg-transparent" />
        <BotonIcono
          icono={deDia ? Moon : Sun}
          nombre={deDia ? t.deNoche : t.deDia}
          onClick={() => {
            almacen.getState().cambiarDocumento({ ambiente: { ...ambiente, hora: deDia ? 21 : 12 } });
          }}
        />
      </div>
    </div>
  );
}
