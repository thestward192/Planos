import { ChevronLeft, Download, Ellipsis, Moon, PanelLeft, Redo2, Sun, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from 'zustand';
import type { AlmacenVivo } from '../estado/almacen';
import { textos } from '../textos/es';
import { BotonIcono } from './base/Boton';
import { Menu } from './base/Menu';
import type { GuardadoEnPantalla } from './useGuardado';
import { cambiarTema, temaGuardado } from './tema';

const t = textos.editor;

interface Props {
  almacen: AlmacenVivo;
  guardado: GuardadoEnPantalla;
  alExportar: () => void;
  /** Solo con el panel al lado; en tablet la hoja se baja con el dedo. */
  panel?: { visible: boolean; alCambiar: (visible: boolean) => void } | undefined;
}

/** Si algo impide guardar, se toca para ver qué hacer. */
function EstadoGuardado({ guardado: { estado, preguntar } }: { guardado: GuardadoEnPantalla }) {
  const mal = estado === 'error' || estado === 'cambio' || estado === 'eliminado';
  return (
    <div role="status" className="shrink-0 px-2 text-sm text-texto2">
      {mal ? (
        <button type="button" onClick={preguntar} className="min-h-11 rounded-lg px-2 text-error">
          {textos.guardado.sinGuardar}
        </button>
      ) : (
        <span className="max-sm:sr-only">{estado === 'guardado' ? textos.guardado.listo : textos.guardado.guardando}</span>
      )}
    </div>
  );
}

export function BarraSuperior({ almacen, guardado, alExportar, panel }: Props) {
  const nombre = useStore(almacen, (s) => s.documento.nombre);
  const puedeDeshacer = useStore(almacen, (s) => s.puedeDeshacer);
  const puedeRehacer = useStore(almacen, (s) => s.puedeRehacer);
  const { deshacer, rehacer } = almacen.getState();
  const [tema, setTema] = useState(temaGuardado);
  const otro = tema === 'oscuro' ? 'claro' : 'oscuro';

  return (
    <header className="flex h-[52px] shrink-0 items-center gap-1 border-b border-linea px-2">
      <button
        type="button"
        onClick={() => { void guardado.salir(); }}
        className="presionable flex min-h-11 shrink-0 items-center gap-1 rounded-xl pr-3 pl-1 hover:bg-relleno"
      >
        <ChevronLeft size={22} strokeWidth={1.75} aria-hidden />
        {textos.proyectos.titulo}
      </button>
      {panel && (
        <BotonIcono
          icono={PanelLeft}
          nombre={panel.visible ? t.ocultarPanel : t.mostrarPanel}
          aria-expanded={panel.visible}
          onClick={() => { panel.alCambiar(!panel.visible); }}
        />
      )}
      <p className="min-w-0 grow truncate px-2 font-semibold">{nombre}</p>
      <EstadoGuardado guardado={guardado} />
      {/* aria-disabled: al llegar al último paso, el botón conserva el foco del teclado */}
      <BotonIcono icono={Undo2} nombre={t.deshacer} aria-disabled={!puedeDeshacer} onClick={deshacer} />
      <BotonIcono icono={Redo2} nombre={t.rehacer} aria-disabled={!puedeRehacer} onClick={rehacer} />
      <Menu
        opciones={[{ texto: textos.proyectos.exportar, icono: Download, alElegir: alExportar }, {
          texto: otro === 'claro' ? t.temaClaro : t.temaOscuro,
          icono: otro === 'claro' ? Sun : Moon,
          alElegir: () => {
            cambiarTema(otro);
            setTema(otro);
          },
        }]}
      >
        <BotonIcono icono={Ellipsis} nombre={t.masOpciones} />
      </Menu>
    </header>
  );
}
