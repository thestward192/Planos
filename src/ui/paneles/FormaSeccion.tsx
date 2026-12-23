import { Trash2 } from 'lucide-react';
import { useStore } from 'zustand';
import { convertirForma, SECCION } from '../../dominio/forma';
import type { Forma, Sector } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { quitarEsquina } from '../acciones';
import { Boton } from '../base/Boton';
import { Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';

const t = textos.seccion;
const FORMAS = (['rect', 'circulo', 'arco', 'libre'] as const).map((valor) => ({ valor, texto: t.formas[valor] }));
const QUIETO = { x: 0, z: 0 };

/** Tipo de forma, sus medidas y la altura del piso. */
export function FormaSeccion({ evento, sector }: { evento: Evento; sector: Sector }) {
  const { almacen, sesion } = evento;
  const vertice = useStore(sesion, (s) => s.vertice);
  const { cambiarForma, cambiarSector, cerrarGrupo } = almacen.getState();
  const { id, contorno: forma, elevacion = 0 } = sector;

  const poner = (nueva: Forma, clave: string) => {
    cambiarForma(id, { forma: nueva, corrido: QUIETO }, { grupo: `${id}:${clave}` });
  };
  const medida = (clave: string, etiqueta: string, valor: number, limites: { min: number; max: number; paso: number }, unidad = 'm') => (
    <Medida
      key={clave}
      etiqueta={etiqueta}
      valor={valor}
      min={Math.min(limites.min, valor)}
      max={Math.max(limites.max, valor)}
      paso={limites.paso}
      unidad={unidad}
      alCambiar={(n) => { poner({ ...forma, [clave]: n } as Forma, clave); }}
      alTerminar={cerrarGrupo}
    />
  );
  const { lado, radio, radioInterior, grueso, angulo, apertura, altura } = SECCION;

  return (
    <Lista titulo={t.forma} {...(forma.t === 'libre' && { pie: t.formaLibrePie })}>
      <Opciones
        etiqueta={t.forma}
        opciones={FORMAS}
        valor={forma.t}
        alCambiar={(tipo) => {
          const elegida = FORMAS.find((f) => f.valor === tipo);
          if (elegida) cambiarForma(id, convertirForma(forma, elegida.valor));
        }}
      />
      {forma.t === 'rect' && [
        medida('ancho', textos.editar.ancho, forma.ancho, lado),
        medida('fondo', textos.editar.fondo, forma.fondo, lado),
      ]}
      {forma.t === 'circulo' && medida('radio', t.radio, forma.radio, radio)}
      {forma.t === 'arco' && [
        medida('radioExt', t.radioExt, forma.radioExt, { ...radio, min: forma.radioInt + grueso }),
        medida('radioInt', t.radioInt, forma.radioInt, { ...radioInterior, max: forma.radioExt - grueso }),
        medida('desde', t.desde, forma.desde, { ...angulo, max: forma.hasta - apertura }, '°'),
        medida('hasta', t.hasta, forma.hasta, { ...angulo, min: forma.desde + apertura }, '°'),
      ]}
      {forma.t === 'libre' && vertice !== null && (
        <div className="grid p-2">
          <Boton tipo="peligro" icono={Trash2} onClick={() => { quitarEsquina(evento); }}>{textos.terreno.quitarEsquina}</Boton>
        </div>
      )}
      <Medida
        etiqueta={t.altura}
        valor={elevacion}
        {...altura}
        alCambiar={(n) => { cambiarSector(id, { elevacion: n }, { grupo: `${id}:altura` }); }}
        alTerminar={cerrarGrupo}
      />
    </Lista>
  );
}
