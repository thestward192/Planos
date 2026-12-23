import { useState } from 'react';
import type { Documento, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { mesasDe } from '../../estado/llenado';
import { contenidoDe, type TipoSeccion } from '../../estado/secciones';
import { textos } from '../../textos/es';
import { Boton } from '../base/Boton';
import { HojaInferior } from '../base/HojaInferior';
import { Segmentado } from '../base/Segmentado';

const t = textos.seccion;
const TIPOS = (['mesas', 'pie', 'butacas'] as const).map((valor) => ({ valor, texto: t.tipos[valor] }));

/** Mesas, de pie o butacas. Si la app había puesto mesas, antes de cambiar pregunta qué hacer con ellas. */
export function TipoDeSeccion({ evento, documento, sector }: { evento: Evento; documento: Documento; sector: Sector }) {
  const [pendiente, setPendiente] = useState<TipoSeccion | null>(null);
  const { cambiarSector, quitar, cerrarGrupo } = evento.almacen.getState();
  const { id, contenido } = sector;
  const { automaticas } = mesasDe(documento, id);

  const cambiar = (tipo: TipoSeccion, quitarMesas: boolean) => {
    const grupo = { grupo: `${id}:tipo` };
    if (quitarMesas) quitar(automaticas.map((m) => m.id), 'borrar', grupo);
    cambiarSector(id, { contenido: contenidoDe(tipo) }, grupo);
    cerrarGrupo();
    setPendiente(null);
  };
  return (
    <div className="p-2">
      <Segmentado<TipoSeccion | ''>
        nombre={t.tipo}
        opciones={TIPOS}
        valor={contenido?.t ?? ''}
        alCambiar={(tipo) => {
          if (!tipo || tipo === contenido?.t) return;
          if (contenido?.t === 'mesas' && contenido.automatico && automaticas.length > 0) setPendiente(tipo);
          else cambiar(tipo, false);
        }}
      />
      <HojaInferior titulo={t.preguntaEliminar} abierta={pendiente !== null} alCerrar={() => { setPendiente(null); }}>
        <p className="text-texto2">{t.cambiaTipoPie(automaticas.length)}</p>
        <div className="grid gap-3">
          <Boton onClick={() => { if (pendiente) cambiar(pendiente, false); }}>{t.dejarMesas}</Boton>
          <Boton tipo="peligro" onClick={() => { if (pendiente) cambiar(pendiente, true); }}>{t.quitarMesas}</Boton>
        </div>
      </HojaInferior>
    </div>
  );
}
