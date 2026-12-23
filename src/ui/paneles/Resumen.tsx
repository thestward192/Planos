import { escribirDinero, escribirNumero } from '../../dominio/numeros';
import type { Documento } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { type FilaDeSeccion, resumenDe } from '../../estado/resumen';
import { textos } from '../../textos/es';
import { Fila, Lista } from '../base/Lista';
import { Segmentado } from '../base/Segmentado';
import { ListaAvisos } from './ListaAvisos';

const t = textos.resumen;
const MONEDAS = (['CRC', 'USD'] as const).map((valor) => ({ valor, texto: t.monedas[valor] }));
const n = (valor: number) => escribirNumero(valor, 0);

function detalleDe({ sector, mesas, sillas, dePie }: FilaDeSeccion): string {
  if (sector.contenido?.t === 'butacas' && sillas === 0) return t.sinButacas;
  return [
    ...(mesas > 0 || sector.contenido?.t !== 'pie' ? [t.detalleMesas(n(mesas), n(sillas))] : []),
    ...(sector.contenido?.t === 'pie' ? [t.detallePie(n(dePie))] : []),
  ].join(' · ');
}

interface Props {
  evento: Evento;
  documento: Documento;
  /** Selecciona y abre Editar. Sin nada, abre los datos del lugar. */
  alIr: (ids: string[]) => void;
}

/** Aforo, avisos, materiales e ingreso, siempre al día. */
export function Resumen({ evento, documento, alIr }: Props) {
  const { secciones, sueltas, total, materiales } = resumenDe(documento);
  const { moneda = 'CRC' } = documento;
  if (documento.orden.length === 0) return <p className="p-4 text-center text-texto2">{t.vacio}</p>;
  return (
    <>
      <Lista titulo={t.aforo} pie={t.guia}>
        <div className="flex items-baseline gap-3 px-4 py-3">
          <span className="grow">{t.total}</span>
          <span className="text-titulo font-bold">{n(total.sillas + total.dePie)}</span>
        </div>
        <Fila etiqueta={t.sentado} valor={n(total.sillas)} />
        <Fila etiqueta={t.dePie} valor={n(total.dePie)} />
        <Fila etiqueta={t.mesas} valor={n(total.mesas)} />
        <Fila etiqueta={t.reglas.cambiar} abre alTocar={() => { alIr([]); }} />
      </Lista>

      <ListaAvisos evento={evento} documento={documento} alIr={alIr} />

      {secciones.length > 0 && (
        <Lista titulo={t.porSeccion}>
          {secciones.map((fila) => (
            <button
              key={fila.sector.id}
              type="button"
              onClick={() => { alIr([fila.sector.id]); }}
              className="grid w-full px-4 py-2.5 text-left -outline-offset-2 active:bg-relleno"
            >
              <span className="flex gap-3">
                <span className="min-w-0 grow truncate">{fila.sector.nombre}</span>
                <span className="shrink-0">{n(fila.sillas + fila.dePie)}</span>
              </span>
              <span className="text-sm text-texto2">{detalleDe(fila)}</span>
            </button>
          ))}
          {(sueltas.mesas > 0 || sueltas.sillas > 0) && (
            <div className="grid px-4 py-2.5">
              <span className="flex gap-3">
                <span className="grow">{t.sueltas}</span>
                <span>{n(sueltas.sillas)}</span>
              </span>
              <span className="text-sm text-texto2">{t.detalleMesas(n(sueltas.mesas), n(sueltas.sillas))}</span>
            </div>
          )}
        </Lista>
      )}

      {materiales.length > 0 && (
        <Lista titulo={t.materiales}>
          {materiales.map(({ nombre, cantidad }) => <Fila key={nombre} etiqueta={nombre} valor={cantidad} />)}
        </Lista>
      )}

      {secciones.length > 0 && (
        <Lista titulo={t.ingreso} pie={`${t.ingresoPie} ${t.monedaPie}`}>
          {secciones.map(({ sector, ingreso }) => (
            <Fila
              key={sector.id}
              etiqueta={sector.nombre}
              valor={sector.precio?.monto ? escribirDinero(ingreso, moneda) : t.sinPrecio}
              abre
              alTocar={() => { alIr([sector.id]); }}
            />
          ))}
          <div className="flex items-baseline gap-3 px-4 py-3 font-semibold">
            <span className="grow">{t.ingresoTotal}</span>
            <span>{escribirDinero(total.ingreso, moneda)}</span>
          </div>
          <div className="p-2">
            <Segmentado
              nombre={t.moneda}
              opciones={MONEDAS}
              valor={moneda}
              alCambiar={(nueva) => { evento.almacen.getState().cambiarDocumento({ moneda: nueva }); }}
            />
          </div>
        </Lista>
      )}
    </>
  );
}
