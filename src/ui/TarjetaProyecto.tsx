import { Copy, Download, Ellipsis, Pencil, Trash2 } from 'lucide-react';
import type { Ficha } from '../estado/proyectos';
import { textos } from '../textos/es';
import { BotonIcono } from './base/Boton';
import { Menu } from './base/Menu';

const t = textos.proyectos;
const FECHA = new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' });

interface Props {
  ficha: Ficha;
  alAbrir: () => void;
  alRenombrar: () => void;
  alDuplicar: () => void;
  alExportar: () => void;
  alEliminar: () => void;
}

export function TarjetaProyecto({ ficha, alAbrir, alRenombrar, alDuplicar, alExportar, alEliminar }: Props) {
  const { nombre, miniatura, actualizado } = ficha;
  return (
    <li className="relative overflow-hidden rounded-xl bg-tarjeta">
      <button type="button" onClick={alAbrir} className="block w-full text-left -outline-offset-2 active:bg-relleno">
        <span className="block aspect-[8/5] bg-relleno">
          {miniatura !== undefined && <img src={miniatura} alt="" className="size-full object-cover" />}
        </span>
        <span className="block py-3 pr-14 pl-4">
          <span className="block truncate font-semibold">{nombre}</span>
          <span className="block truncate text-sm text-texto2">{FECHA.format(actualizado)}</span>
        </span>
      </button>
      <div className="absolute right-2 bottom-3">
        <Menu
          opciones={[
            { texto: t.renombrar, icono: Pencil, alElegir: alRenombrar },
            { texto: t.duplicar, icono: Copy, alElegir: alDuplicar },
            { texto: t.exportar, icono: Download, alElegir: alExportar },
            { texto: t.eliminar, icono: Trash2, alElegir: alEliminar, peligro: true },
          ]}
        >
          <BotonIcono icono={Ellipsis} nombre={t.opcionesDe(nombre)} />
        </Menu>
      </div>
    </li>
  );
}
