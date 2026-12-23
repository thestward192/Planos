import { ChevronLeft, Copy, LogOut, Trash2 } from 'lucide-react';
import { CATALOGO } from '../../catalogo/indice';
import { ocupadosDe, seccionesDe } from '../../catalogo/ocupados';
import { puntosDeForma } from '../../dominio/forma';
import { cajaDe } from '../../dominio/geometria';
import { buscarProblemas } from '../../dominio/problemas';
import type { Documento, Pieza } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { eliminarSeleccion } from '../acciones';
import { Boton } from '../base/Boton';
import { CampoTexto } from '../base/CampoTexto';
import { Cantidad } from '../base/Cantidad';
import { Interruptor } from '../base/Interruptor';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';

const t = textos.editar;

interface Props {
  evento: Evento;
  documento: Documento;
  pieza: Pieza;
  alElegir: (ids: string[]) => void;
}

/** Está encimada o fuera del terreno. Es un aviso, no un error: la pieza se queda donde está. */
function AvisosDeLugar({ documento, id }: { documento: Documento; id: string }) {
  const problema = buscarProblemas(documento.terreno.contorno, ocupadosDe(documento), seccionesDe(documento)).get(id);
  const nombres = (problema?.encimadaCon ?? []).map((otro) => documento.objetos[otro]?.nombre ?? otro);
  return (
    <div role="status" className="text-sm text-error">
      {nombres.length > 0 && <p>{t.encimada(new Intl.ListFormat('es').format(nombres))}</p>}
      {problema?.fuera && <p>{t.fuera}</p>}
      {problema?.fueraDeSeccion && <p>{textos.seccion.seSale}</p>}
    </div>
  );
}

/** Se arma solo con lo que declara la pieza en el catálogo: un campo nuevo aparece sin tocar esto. */
export function EditarPieza({ evento, documento, pieza, alElegir }: Props) {
  const { almacen, comandos } = evento;
  const { cambiarPieza, cambiarPadre, mover, cerrarGrupo } = almacen.getState();
  const def = CATALOGO.get(pieza.tipo);
  const { id } = pieza;
  const padre = pieza.padre === null ? undefined : documento.objetos[pieza.padre];
  const seccion = padre?.clase === 'sector' ? padre : undefined;
  const caja = cajaDe(seccion ? puntosDeForma(seccion.contorno) : documento.terreno.contorno);

  // Las que caben según la pieza: se le piden de más y ella pone su límite.
  const { asientos } = pieza;
  const caben = asientos && def?.asientos ? def.asientos({ ...pieza, asientos: { ...asientos, cantidad: 9999 } }).length : 0;

  // Se mide desde el centro del terreno, que puede no ser el origen, o desde el de su sección
  const centro = seccion ? { x: 0, z: 0 } : { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };
  const posicion = (eje: 'x' | 'z', etiqueta: string, min: number, max: number) => (
    <Medida
      etiqueta={etiqueta}
      valor={pieza[eje] - centro[eje]}
      min={Math.min(min, pieza[eje]) - centro[eje]}
      max={Math.max(max, pieza[eje]) - centro[eje]}
      paso={0.25}
      alCambiar={(valor) => { mover([{ id, [eje]: valor + centro[eje] }], { grupo: `${id}:${eje}` }); }}
      alTerminar={cerrarGrupo}
    />
  );

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => { alElegir(seccion ? [seccion.id] : []); }}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-3 text-texto2"
        >
          <ChevronLeft size={20} aria-hidden />
          {seccion?.nombre ?? t.volver}
        </button>
        <h2 className="text-titulo font-bold">{pieza.nombre}</h2>
        <AvisosDeLugar documento={documento} id={id} />
      </div>

      <Lista>
        <Fila etiqueta={t.tipo} valor={def?.nombre ?? pieza.tipo} />
        <CampoTexto etiqueta={t.nombre} valor={pieza.nombre} alCambiar={(nombre) => { cambiarPieza(id, { nombre }); }} />
        <Fila etiqueta={t.codigo} valor={pieza.codigo} />
      </Lista>
      {seccion && (
        <Boton icono={LogOut} onClick={() => { cambiarPadre([id], null); }}>{textos.seccion.sacar}</Boton>
      )}
      <Lista pie={t.bloqueadaPie}>
        <Interruptor etiqueta={t.bloqueada} activo={pieza.bloqueado} alCambiar={comandos.bloquear} />
      </Lista>

      {/* Bloqueada, los campos se ven pero no se pueden usar */}
      <div inert={pieza.bloqueado} className="grid gap-6 inert:opacity-40">
      {def && Object.keys(def.medidas).length > 0 && (
        <Lista titulo={t.medidas}>
          {Object.entries(def.medidas).map(([clave, m]) => (
            <Medida
              key={clave}
              etiqueta={textoDeCampo('medidas', clave)}
              valor={pieza.medidas[clave] ?? m.base}
              min={m.min}
              max={m.max}
              paso={m.paso}
              unidad={m.unidad}
              alCambiar={(valor) => { cambiarPieza(id, { medidas: { [clave]: valor } }, { grupo: `${id}:${clave}` }); }}
              alTerminar={cerrarGrupo}
            />
          ))}
        </Lista>
      )}

      {asientos && caben > 0 && (
        <Lista titulo={t.sillas} pie={t.sillasQueCaben(caben)}>
          <Cantidad
            etiqueta={t.sillas}
            valor={Math.min(asientos.cantidad, caben)}
            min={0}
            max={caben}
            alCambiar={(cantidad) => { cambiarPieza(id, { asientos: { cantidad } }); }}
          />
        </Lista>
      )}

      {def && Object.keys({ ...def.estilos, ...def.opciones }).length > 0 && (
        <Lista titulo={t.estilo}>
          {Object.entries(def.estilos).map(([clave, valores]) => (
            <Opciones
              key={clave}
              etiqueta={textoDeCampo('estilos', clave)}
              valor={pieza.estilo[clave] ?? valores[0]}
              opciones={valores.map((valor) => ({
                valor,
                texto: textoDeCampo('valores', valor),
                colores: def.muestras?.[clave]?.[valor],
              }))}
              alCambiar={(valor) => { cambiarPieza(id, { estilo: { [clave]: valor } }); }}
            />
          ))}
          {Object.entries(def.opciones).map(([clave, inicial]) => (
            <Interruptor
              key={clave}
              etiqueta={textoDeCampo('opciones', clave)}
              activo={pieza.opciones[clave] ?? inicial}
              alCambiar={(activo) => { cambiarPieza(id, { opciones: { [clave]: activo } }); }}
            />
          ))}
        </Lista>
      )}

      <Lista titulo={t.posicion} {...(pieza.padre === null && { pie: t.posicionPie })}>
        {posicion('x', t.aLoAncho, caja.minX, caja.maxX)}
        {posicion('z', t.aLoLargo, caja.minZ, caja.maxZ)}
        <Medida
          etiqueta={t.giro}
          valor={pieza.giro}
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
        <Boton icono={Copy} onClick={comandos.duplicar}>{t.duplicar}</Boton>
        <Boton
          tipo="peligro"
          icono={Trash2}
          disabled={pieza.bloqueado}
          onClick={() => { eliminarSeleccion(evento); }}
        >
          {t.eliminar}
        </Boton>
      </div>
    </>
  );
}
