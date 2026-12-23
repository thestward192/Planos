import { ChevronLeft, Copy, Trash2 } from 'lucide-react';
import { CATALOGO } from '../../catalogo/indice';
import { cajaDe } from '../../dominio/geometria';
import type { Pieza, Punto } from '../../dominio/tipos';
import type { AlmacenVivo } from '../../estado/almacen';
import { duplicarAlLado } from '../../estado/colocar';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { avisarCambio } from '../avisarCambio';
import { Boton } from '../base/Boton';
import { CampoTexto } from '../base/CampoTexto';
import { Cantidad } from '../base/Cantidad';
import { Interruptor } from '../base/Interruptor';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';

const t = textos.editar;

interface Props {
  almacen: AlmacenVivo;
  pieza: Pieza;
  contorno: Punto[];
  alElegir: (id: string | null) => void;
}

/** Se arma solo con lo que declara la pieza en el catálogo: un campo nuevo aparece sin tocar esto. */
export function EditarPieza({ almacen, pieza, contorno, alElegir }: Props) {
  const { cambiarPieza, mover, quitar, cerrarGrupo } = almacen.getState();
  const def = CATALOGO.get(pieza.tipo);
  const { id } = pieza;
  const caja = cajaDe(contorno);

  // Las que caben según la pieza: se le piden de más y ella pone su límite.
  const { asientos } = pieza;
  const caben = asientos && def?.asientos ? def.asientos({ ...pieza, asientos: { ...asientos, cantidad: 9999 } }).length : 0;

  const posicion = (eje: 'x' | 'z', etiqueta: string, min: number, max: number) => (
    <Medida
      etiqueta={etiqueta}
      valor={pieza[eje]}
      min={Math.min(min, pieza[eje])}
      max={Math.max(max, pieza[eje])}
      paso={0.25}
      alCambiar={(valor) => { mover([{ id, [eje]: valor }], { grupo: `${id}:${eje}` }); }}
      alTerminar={cerrarGrupo}
    />
  );

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => { alElegir(null); }}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-3 text-texto2"
        >
          <ChevronLeft size={20} aria-hidden />
          {t.volver}
        </button>
        <h2 className="text-titulo font-bold">{pieza.nombre}</h2>
      </div>

      <Lista>
        <Fila etiqueta={t.tipo} valor={def?.nombre ?? pieza.tipo} />
        <CampoTexto etiqueta={t.nombre} valor={pieza.nombre} alCambiar={(nombre) => { cambiarPieza(id, { nombre }); }} />
        <Fila etiqueta={t.codigo} valor={pieza.codigo} />
      </Lista>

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

      <div className="grid grid-cols-2 gap-3">
        <Boton icono={Copy} onClick={() => { alElegir(duplicarAlLado(almacen, pieza)); }}>{t.duplicar}</Boton>
        <Boton
          tipo="peligro"
          icono={Trash2}
          onClick={() => {
            quitar([id], 'borrar');
            alElegir(null);
            avisarCambio(almacen, t.eliminada(pieza.nombre));
          }}
        >
          {t.eliminar}
        </Boton>
      </div>
    </>
  );
}
