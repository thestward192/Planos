import { Search } from 'lucide-react';
import { useState } from 'react';
import type { DefPieza } from '../../catalogo/contrato';
import { CATALOGO } from '../../catalogo/indice';
import { escribirNumero } from '../../dominio/numeros';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { Lista } from '../base/Lista';
import { Miniatura } from './Miniatura';

const PIEZAS = [...CATALOGO.values()];
const FAMILIAS = [...new Set(PIEZAS.map((def) => def.familia))];

/** Sin tildes ni mayúsculas, para que "diametro" encuentre "Diámetro". */
const simple = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Medida base: diámetro, o ancho × fondo. */
function medidaBase({ medidas }: DefPieza): string {
  const { diametro, ancho, fondo } = medidas;
  const valores = diametro ? [diametro] : [ancho, fondo].filter((m) => m !== undefined);
  return valores.length ? `${valores.map((m) => escribirNumero(m.base)).join(' × ')} m` : '';
}

/** Catálogo por secciones. */
export function Agregar({ alAgregar }: { alAgregar: (def: DefPieza) => void }) {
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
            <button
              key={def.tipo}
              type="button"
              onClick={() => { alAgregar(def); }}
              className="flex w-full items-center gap-3 px-4 py-2 text-left -outline-offset-2 active:bg-relleno"
            >
              <Miniatura def={def} />
              <span className="min-w-0 grow">
                <span className="block">{def.nombre}</span>
                <span className="block text-sm text-texto2">{medidaBase(def)}</span>
              </span>
            </button>
          ))}
        </Lista>
      ))}
      <p role="status" className="px-4 text-sm text-texto2">
        {secciones.length > 0 ? textos.agregar.pie : textos.agregar.sinResultados(busqueda.trim())}
      </p>
    </>
  );
}
