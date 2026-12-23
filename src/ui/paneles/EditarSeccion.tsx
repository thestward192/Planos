import { ChevronLeft, Copy, Trash2 } from 'lucide-react';
import { problemasDe } from '../../catalogo/ocupados';
import { cajaDe } from '../../dominio/geometria';
import type { Documento, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { COLORES_SECCION } from '../../estado/secciones';
import { textos } from '../../textos/es';
import { eliminarSeleccion } from '../acciones';
import { Boton } from '../base/Boton';
import { CampoTexto } from '../base/CampoTexto';
import { Interruptor } from '../base/Interruptor';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';
import { BordeSeccion } from './BordeSeccion';
import { FormaSeccion } from './FormaSeccion';
import { LlenadoMesas } from './LlenadoMesas';
import { MesasDeSeccion } from './MesasDeSeccion';
import { PrecioSeccion } from './PrecioSeccion';
import { TipoDeSeccion } from './TipoDeSeccion';

const t = textos.seccion;
const e = textos.editar;
const COLORES = Object.entries(COLORES_SECCION).map(([clave, color]) => ({
  valor: color as string, texto: t.colores[clave as keyof typeof COLORES_SECCION], colores: [color],
}));

interface Props {
  evento: Evento;
  documento: Documento;
  sector: Sector;
  alElegir: (ids: string[]) => void;
}

/** Todo lo que se puede ajustar de una sección. */
export function EditarSeccion({ evento, documento, sector, alElegir }: Props) {
  const { almacen, comandos } = evento;
  const { cambiarSector, mover, cerrarGrupo } = almacen.getState();
  const { id, contenido } = sector;
  const mesas = documento.orden.flatMap((o) => {
    const objeto = documento.objetos[o];
    return objeto?.padre === id ? [objeto] : [];
  });
  const problemas = problemasDe(documento);
  const problema = problemas.get(id);
  const seSalen = mesas.filter((m) => problemas.get(m.id)?.fueraDeSeccion).length;
  const caja = cajaDe(documento.terreno.contorno);
  const centro = { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };

  const posicion = (eje: 'x' | 'z', etiqueta: string, min: number, max: number) => (
    <Medida
      etiqueta={etiqueta}
      valor={sector[eje] - centro[eje]}
      min={Math.min(min, sector[eje]) - centro[eje]}
      max={Math.max(max, sector[eje]) - centro[eje]}
      paso={0.25}
      alCambiar={(n) => { mover([{ id, [eje]: n + centro[eje] }], { grupo: `${id}:${eje}` }); }}
      alTerminar={cerrarGrupo}
    />
  );

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => { alElegir([]); }}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-3 text-texto2"
        >
          <ChevronLeft size={20} aria-hidden />
          {e.volver}
        </button>
        <h2 className="text-titulo font-bold">{sector.nombre}</h2>
        <div role="status" className="text-sm text-error">
          {problema && problema.encimadaCon.length > 0 && (
            <p>{e.encimada(new Intl.ListFormat('es').format(problema.encimadaCon.map((o) => documento.objetos[o]?.nombre ?? o)))}</p>
          )}
          {problema?.fuera && <p>{e.fuera}</p>}
          {seSalen > 0 && <p>{t.seSalen(seSalen)}</p>}
        </div>
      </div>

      <Lista {...(contenido?.t === 'butacas' && { pie: t.butacasPie })}>
        <CampoTexto etiqueta={e.nombre} valor={sector.nombre} alCambiar={(nombre) => { cambiarSector(id, { nombre }); }} />
        <Fila etiqueta={e.codigo} valor={sector.codigo} />
        <TipoDeSeccion evento={evento} documento={documento} sector={sector} />
      </Lista>
      <Lista pie={e.bloqueadaPie}>
        <Interruptor etiqueta={e.bloqueada} activo={sector.bloqueado} alCambiar={comandos.bloquear} />
      </Lista>

      {contenido?.t === 'mesas' && (
        <div inert={sector.bloqueado} className="grid gap-6 inert:opacity-40">
          <LlenadoMesas evento={evento} documento={documento} sector={sector} contenido={contenido} />
        </div>
      )}
      <div inert={sector.bloqueado} className="inert:opacity-40">
        <PrecioSeccion evento={evento} documento={documento} sector={sector} />
      </div>
      <MesasDeSeccion evento={evento} documento={documento} sector={sector} alElegir={alElegir} />

      {/* Bloqueada, los campos se ven pero no se pueden usar */}
      <div inert={sector.bloqueado} className="grid gap-6 inert:opacity-40">
        <FormaSeccion evento={evento} sector={sector} />
        <BordeSeccion evento={evento} sector={sector} />
        <Lista titulo={t.color}>
          <Opciones etiqueta={t.colorPie} opciones={COLORES} valor={sector.color} alCambiar={(color) => { cambiarSector(id, { color }); }} />
        </Lista>
        <Lista titulo={e.posicion} pie={sector.contorno.t === 'arco' ? t.posicionArco : e.posicionPie}>
          {posicion('x', e.aLoAncho, caja.minX, caja.maxX)}
          {posicion('z', e.aLoLargo, caja.minZ, caja.maxZ)}
          <Medida
            etiqueta={e.giro}
            valor={sector.giro}
            min={-180}
            max={180}
            paso={15}
            unidad="°"
            alCambiar={(giro) => { mover([{ id, giro }], { grupo: `${id}:giro` }); }}
            alTerminar={cerrarGrupo}
          />
        </Lista>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Boton icono={Copy} onClick={comandos.duplicar}>{e.duplicar}</Boton>
        <Boton tipo="peligro" icono={Trash2} disabled={sector.bloqueado} onClick={() => { eliminarSeleccion(evento); }}>
          {e.eliminar}
        </Boton>
      </div>
    </>
  );
}
