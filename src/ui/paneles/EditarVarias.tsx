import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalSpaceBetween,
  AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceBetween, ChevronLeft, Copy, type LucideIcon, Trash2,
} from 'lucide-react';
import type { Alineacion } from '../../dominio/alinear';
import type { Objeto } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { eliminarSeleccion } from '../acciones';
import { Boton, BotonIcono } from '../base/Boton';
import { Interruptor } from '../base/Interruptor';
import { Fila, Lista } from '../base/Lista';

const t = textos.editar;
const ALINEAR: [Alineacion, LucideIcon][] = [
  ['izquierda', AlignStartVertical],
  ['centro', AlignCenterVertical],
  ['derecha', AlignEndVertical],
  ['arriba', AlignStartHorizontal],
  ['medio', AlignCenterHorizontal],
  ['abajo', AlignEndHorizontal],
];

interface Props {
  evento: Evento;
  objetos: Objeto[];
  alElegir: (ids: string[]) => void;
}

/** Varias piezas a la vez: alinearlas, repartirlas y lo que se hace con todas. */
export function EditarVarias({ evento, objetos, alElegir }: Props) {
  const { comandos } = evento;
  const libres = objetos.filter((o) => !o.bloqueado).length;
  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => { alElegir([]); }}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-3 text-texto2"
        >
          <ChevronLeft size={20} aria-hidden />
          {t.volver}
        </button>
        <h2 className="text-titulo font-bold">{t.varias(objetos.length)}</h2>
      </div>
      <Lista titulo={t.alinear}>
        <div className="flex justify-between px-1.5 py-1">
          {ALINEAR.map(([modo, icono]) => (
            <BotonIcono
              key={modo}
              icono={icono}
              nombre={t.alineaciones[modo]}
              disabled={libres < 2}
              onClick={() => { comandos.alinear(modo); }}
            />
          ))}
        </div>
      </Lista>
      <Lista titulo={t.repartir} {...(libres < 3 && { pie: t.repartirPie })}>
        <div className="grid grid-cols-2 gap-2 p-2">
          <Boton icono={AlignHorizontalSpaceBetween} disabled={libres < 3} onClick={() => { comandos.distribuir('x'); }}>
            {t.repartirAncho}
          </Boton>
          <Boton icono={AlignVerticalSpaceBetween} disabled={libres < 3} onClick={() => { comandos.distribuir('z'); }}>
            {t.repartirLargo}
          </Boton>
        </div>
      </Lista>
      <Lista titulo={t.seleccionadas}>
        {objetos.map((o) => (
          <Fila key={o.id} etiqueta={o.nombre} valor={o.codigo} abre alTocar={() => { alElegir([o.id]); }} />
        ))}
      </Lista>
      <Lista pie={t.bloqueadaPie}>
        <Interruptor etiqueta={t.bloqueadas} activo={libres === 0} alCambiar={comandos.bloquear} />
      </Lista>
      <div className="grid grid-cols-2 gap-3">
        <Boton icono={Copy} onClick={comandos.duplicar}>{t.duplicar}</Boton>
        <Boton tipo="peligro" icono={Trash2} disabled={libres === 0} onClick={() => { eliminarSeleccion(evento); }}>
          {t.eliminar}
        </Boton>
      </div>
    </>
  );
}
