import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { conTipo } from '../../catalogo/cambiarTipo';
import { CATALOGO } from '../../catalogo/indice';
import type { Documento, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { type ContenidoMesas, mesaModelo, mesasDe, TOPE_MESAS } from '../../estado/llenado';
import { textos } from '../../textos/es';
import { avisarCambio } from '../avisarCambio';
import { Boton } from '../base/Boton';
import { Cantidad } from '../base/Cantidad';
import { Interruptor } from '../base/Interruptor';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';
import { CamposPieza } from './CamposPieza';
import { TipoDePieza } from './TipoDePieza';

const t = textos.llenado;
const PATRONES = (['cuadricula', 'intercalado', 'curva'] as const).map((valor) => ({ valor, texto: t.patrones[valor] }));
const LIMITES = { separacion: { min: 0, max: 5, paso: 0.1 }, margen: { min: 0, max: 5, paso: 0.1 } };

interface Props {
  evento: Evento;
  documento: Documento;
  sector: Sector;
  contenido: ContenidoMesas;
}

/** Cómo se llena sola una sección. Cada cambio se ve en el momento. */
export function LlenadoMesas({ evento, documento, sector, contenido }: Props) {
  const { almacen } = evento;
  const { cambiarSector, acomodarTodas, cerrarGrupo } = almacen.getState();
  const [viendoMesa, setViendoMesa] = useState(false);
  const { id } = sector;
  const { automatico = false, patron, cantidad, orientar = false } = contenido;
  const def = CATALOGO.get(contenido.mesa);
  const { automaticas, fijas } = mesasDe(documento, id);
  const puestas = automaticas.length + fijas.length;
  const tocadas = fijas.filter((m) => m.fijada && !m.bloqueado).length;

  const poner = (cambios: Partial<ContenidoMesas>, clave?: string) => {
    cambiarSector(id, { contenido: { ...contenido, ...cambios } }, clave ? { grupo: `${id}:${clave}` } : undefined);
  };
  const medida = (clave: 'separacion' | 'margen') => (
    <Medida
      etiqueta={t[clave]}
      valor={contenido[clave]}
      min={LIMITES[clave].min}
      max={Math.max(LIMITES[clave].max, contenido[clave])}
      paso={LIMITES[clave].paso}
      alCambiar={(n) => { poner({ [clave]: n }, clave); }}
      alTerminar={cerrarGrupo}
    />
  );

  if (!automatico) {
    return (
      <div className="grid gap-2">
        <Boton tipo="principal" onClick={() => { poner({ automatico: true }); }}>{t.llenar}</Boton>
        <p className="px-4 text-sm text-texto2">{t.llenarPie}</p>
      </div>
    );
  }

  const resultado = cantidad !== 'maxima' && puestas < cantidad ? t.noEntran(cantidad, puestas)
    : puestas === 0 ? t.ninguna
      : cantidad === 'maxima' && puestas >= TOPE_MESAS ? t.tope(TOPE_MESAS) : t.entraron(puestas);
  const modelo = mesaModelo(contenido);

  return (
    <>
      <Lista titulo={t.titulo} pie={t.pie}>
        <Interruptor etiqueta={t.automatico} activo alCambiar={() => { poner({ automatico: false }); }} />
        <p role="status" className="px-4 py-3">{resultado}</p>
        <TipoDePieza
          tipo={contenido.mesa}
          alCambiar={(mesa) => {
            const { medidas, estilo, opciones, asientos } = conTipo(modelo, mesa);
            poner({ mesa, plantilla: { medidas, estilo, opciones, ...(asientos && { asientos }) } });
          }}
        />
        <Interruptor
          etiqueta={t.maxima}
          activo={cantidad === 'maxima'}
          alCambiar={(maxima) => { poner({ cantidad: maxima ? 'maxima' : puestas }); }}
        />
        {cantidad !== 'maxima' && (
          <Cantidad
            etiqueta={t.cantidad}
            valor={cantidad}
            min={0}
            max={TOPE_MESAS}
            alCambiar={(n) => { poner({ cantidad: n }, 'cantidad'); }}
            alTerminar={cerrarGrupo}
          />
        )}
        <Opciones
          etiqueta={t.patron}
          opciones={PATRONES}
          valor={patron}
          alCambiar={(valor) => {
            const elegido = PATRONES.find((p) => p.valor === valor);
            if (elegido) poner({ patron: elegido.valor });
          }}
        />
        {medida('separacion')}
        {medida('margen')}
        <Interruptor etiqueta={t.orientar} activo={orientar} alCambiar={(activo) => { poner({ orientar: activo }); }} />
        {tocadas > 0 && (
          <div className="grid gap-2 p-4">
            <p className="text-sm text-texto2">{t.tocadas(tocadas)}</p>
            <Boton
              icono={RotateCcw}
              onClick={() => {
                acomodarTodas(id);
                avisarCambio(almacen, t.acomodadas);
              }}
            >
              {t.acomodar}
            </Boton>
          </div>
        )}
        {def && (
          <Fila etiqueta={t.diseno} valor={viendoMesa ? t.ocultar : ''} abre alTocar={() => { setViendoMesa(!viendoMesa); }} />
        )}
      </Lista>
      {def && viendoMesa && (
        <CamposPieza
          def={def}
          pieza={modelo}
          alCambiar={(cambios, clave) => {
            const { medidas, estilo, opciones, asientos } = modelo;
            poner({
              plantilla: {
                medidas: { ...medidas, ...cambios.medidas } as typeof medidas,
                estilo: { ...estilo, ...cambios.estilo } as typeof estilo,
                opciones: { ...opciones, ...cambios.opciones } as typeof opciones,
                ...(asientos && { asientos: { ...asientos, ...cambios.asientos } as typeof asientos }),
              },
            }, clave && `mesa:${clave}`);
          }}
          alTerminar={cerrarGrupo}
        />
      )}
    </>
  );
}
