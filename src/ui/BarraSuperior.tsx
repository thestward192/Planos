import { Ellipsis, Moon, PanelLeft, Redo2, Sun, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from 'zustand';
import type { AlmacenVivo } from '../estado/almacen';
import { textos } from '../textos/es';
import { BotonIcono } from './base/Boton';
import { Menu } from './base/Menu';
import { cambiarTema, temaGuardado } from './tema';

const t = textos.editor;

interface Props {
  almacen: AlmacenVivo;
  /** Solo con el panel al lado; en tablet la hoja se baja con el dedo. */
  panel?: { visible: boolean; alCambiar: (visible: boolean) => void } | undefined;
}

export function BarraSuperior({ almacen, panel }: Props) {
  const nombre = useStore(almacen, (s) => s.documento.nombre);
  const puedeDeshacer = useStore(almacen, (s) => s.puedeDeshacer);
  const puedeRehacer = useStore(almacen, (s) => s.puedeRehacer);
  const { deshacer, rehacer } = almacen.getState();
  const [tema, setTema] = useState(temaGuardado);
  const otro = tema === 'oscuro' ? 'claro' : 'oscuro';

  return (
    <header className="flex h-[52px] shrink-0 items-center gap-1 border-b border-linea px-2">
      {panel && (
        <BotonIcono
          icono={PanelLeft}
          nombre={panel.visible ? t.ocultarPanel : t.mostrarPanel}
          aria-expanded={panel.visible}
          onClick={() => { panel.alCambiar(!panel.visible); }}
        />
      )}
      <p className="min-w-0 grow truncate px-2 font-semibold">{nombre}</p>
      {/* aria-disabled: al llegar al último paso, el botón conserva el foco del teclado */}
      <BotonIcono icono={Undo2} nombre={t.deshacer} aria-disabled={!puedeDeshacer} onClick={deshacer} />
      <BotonIcono icono={Redo2} nombre={t.rehacer} aria-disabled={!puedeRehacer} onClick={rehacer} />
      <Menu
        opciones={[{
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
