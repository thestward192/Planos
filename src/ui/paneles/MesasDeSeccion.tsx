import { LogIn } from 'lucide-react';
import { useState } from 'react';
import type { Documento, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { sueltasEncima } from '../../estado/secciones';
import { textos } from '../../textos/es';
import { Boton } from '../base/Boton';
import { Fila, Lista } from '../base/Lista';

const t = textos.seccion;
/** Con más, la lista empieza recogida para no tapar el resto del panel. */
const A_LA_VISTA = 6;

interface Props {
  evento: Evento;
  documento: Documento;
  sector: Sector;
  alElegir: (ids: string[]) => void;
}

/** Lo que hay dentro de una sección, y lo suelto que está encima. */
export function MesasDeSeccion({ evento, documento, sector: { id }, alElegir }: Props) {
  const [todas, setTodas] = useState(false);
  const mesas = documento.orden.flatMap((o) => {
    const objeto = documento.objetos[o];
    return objeto?.padre === id ? [objeto] : [];
  });
  const sueltas = sueltasEncima(documento, id);
  const visibles = todas || mesas.length <= A_LA_VISTA + 1 ? mesas : mesas.slice(0, A_LA_VISTA);
  return (
    <Lista titulo={t.mesas} {...(mesas.length > 0 && { pie: t.mesasPie })}>
      {visibles.map((m) => (
        <Fila key={m.id} etiqueta={m.nombre} valor={m.codigo} abre alTocar={() => { alElegir([m.id]); }} />
      ))}
      {visibles.length < mesas.length && (
        <Fila etiqueta={t.verTodas(mesas.length)} valor="" abre alTocar={() => { setTodas(true); }} />
      )}
      {mesas.length === 0 && <p className="px-4 py-3 text-texto2">{t.sinMesas}</p>}
      {sueltas.length > 0 && (
        <div className="grid p-2">
          <Boton icono={LogIn} onClick={() => { evento.almacen.getState().cambiarPadre(sueltas, id); }}>{t.meter(sueltas.length)}</Boton>
        </div>
      )}
    </Lista>
  );
}
