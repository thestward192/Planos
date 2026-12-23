import { Search } from 'lucide-react';
import { useState } from 'react';
import type { DefPieza } from '../../catalogo/contrato';
import { CATALOGO } from '../../catalogo/indice';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { Lista } from '../base/Lista';
import { type Destino, FilaPieza } from './FilaPieza';

const PIEZAS = [...CATALOGO.values()];
const FAMILIAS = [...new Set(PIEZAS.map((def) => def.familia))];

/** Sin tildes ni mayúsculas, para que "diametro" encuentre "Diámetro". */
const simple = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface Props {
  alAgregar: (def: DefPieza) => void;
  destino: Destino;
}

/** Catálogo por secciones. */
export function Agregar({ alAgregar, destino }: Props) {
  const [busqueda, setBusqueda] = useState('');
  const buscado = simple(busqueda.trim());
  const secciones = FAMILIAS.map((familia) => {
    const titulo = textoDeCampo('familias', familia);
    const piezas = PIEZAS.filter((d) => d.familia === familia && simple(`${d.nombre} ${titulo}`).includes(buscado));
    return { familia, titulo, piezas };
  }).filter((s) => s.piezas.length > 0);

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
      {secciones.map(({ familia, titulo, piezas }) => (
        <Lista key={familia} titulo={titulo}>
          {piezas.map((def) => (
            <FilaPieza key={def.tipo} def={def} alAgregar={alAgregar} destino={destino} />
          ))}
        </Lista>
      ))}
      <p role="status" className="px-4 text-sm text-texto2">
        {secciones.length > 0 ? textos.agregar.pie : textos.agregar.sinResultados(busqueda.trim())}
      </p>
    </>
  );
}
