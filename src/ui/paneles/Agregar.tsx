import { Search } from 'lucide-react';
import { useState } from 'react';
import type { DefPieza } from '../../catalogo/contrato';
import { CATALOGO } from '../../catalogo/indice';
import { COLORES_SECCION, type TipoSeccion } from '../../estado/secciones';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { Lista } from '../base/Lista';
import { type Destino, FilaPieza } from './FilaPieza';

const PIEZAS = [...CATALOGO.values()];
const FAMILIAS = [...new Set(PIEZAS.map((def) => def.familia))];

/** Sin tildes ni mayúsculas, para que "diametro" encuentre "Diámetro". */
const simple = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const COLOR = { mesas: COLORES_SECCION.violeta, pie: COLORES_SECCION.turquesa, butacas: COLORES_SECCION.azul };
const TIPOS = (['mesas', 'pie', 'butacas'] as const).map((tipo) => ({
  tipo, nombre: textos.seccion.nuevas[tipo], pie: textos.seccion.nuevasPie[tipo], color: COLOR[tipo],
}));

interface Props {
  alAgregarSeccion: (tipo: TipoSeccion) => void;
  alAgregar: (def: DefPieza) => void;
  destino: Destino;
}

/** Catálogo por secciones. */
export function Agregar({ alAgregar, alAgregarSeccion, destino }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const buscado = simple(busqueda.trim());
  const secciones = FAMILIAS.map((familia) => {
    const titulo = textoDeCampo('familias', familia);
    const piezas = PIEZAS.filter((d) => d.familia === familia && simple(`${d.nombre} ${titulo}`).includes(buscado));
    return { familia, titulo, piezas };
  }).filter((s) => s.piezas.length > 0);

  const nuevas = TIPOS.filter((n) => simple(`${n.nombre} ${textos.seccion.titulo}`).includes(buscado));

  return (
    <>
      <label className="flex min-h-11 items-center gap-2 rounded-xl bg-relleno px-3">
        <Search size={18} aria-hidden className="shrink-0 text-texto2" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => { setBusqueda(e.currentTarget.value); }}
          placeholder={textos.agregar.buscar}
          aria-label={textos.agregar.buscar}
          className="h-11 min-w-0 grow outline-none placeholder:text-texto2"
        />
      </label>
      {nuevas.length > 0 && (
        <Lista titulo={textos.seccion.titulo}>
          {nuevas.map(({ tipo, nombre, pie, color }) => (
            <button
              key={tipo}
              type="button"
              onClick={() => { alAgregarSeccion(tipo); }}
              className="flex w-full items-center gap-3 px-4 py-2 text-left -outline-offset-2 active:bg-relleno"
            >
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-lg bg-relleno">
                <span className="h-6 w-8 rounded-sm border-2" style={{ borderColor: color, background: `${color}55` }} />
              </span>
              <span className="min-w-0 grow">
                <span className="block">{nombre}</span>
                <span className="block text-sm text-texto2">{pie}</span>
              </span>
            </button>
          ))}
        </Lista>
      )}
      {secciones.map(({ familia, titulo, piezas }) => (
        <Lista key={familia} titulo={titulo}>
          {piezas.map((def) => (
            <FilaPieza key={def.tipo} def={def} alAgregar={alAgregar} destino={destino} />
          ))}
        </Lista>
      ))}
      <p role="status" className="px-4 text-sm text-texto2">
        {secciones.length + nuevas.length > 0 ? textos.agregar.pie : textos.agregar.sinResultados(busqueda.trim())}
      </p>
    </>
  );
}
