import { ChevronRight, CircleAlert, Info, type LucideIcon, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import type { Documento } from '../../dominio/tipos';
import { type Aviso, avisosDe, corregir, type Nivel } from '../../estado/avisos';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { avisarCambio } from '../avisarCambio';
import { mostrarAviso } from '../base/avisoActual';
import { Boton } from '../base/Boton';
import { Fila, Lista } from '../base/Lista';

const t = textos.resumen;
const ICONOS: Record<Nivel, [LucideIcon, string]> = {
  rojo: [CircleAlert, 'text-error'],
  naranja: [TriangleAlert, 'text-aviso'],
  gris: [Info, 'text-texto2'],
};
/** Los que se ven de entrada; van primero los más importantes. */
const A_LA_VISTA = 6;

interface Props {
  evento: Evento;
  documento: Documento;
  /** Selecciona lo que nombra el aviso. */
  alIr: (ids: string[]) => void;
}

/** Lo que conviene revisar. Tocar un aviso lleva a lo que nombra; algunos se corrigen solos. */
export function ListaAvisos({ evento, documento, alIr }: Props) {
  const [todos, setTodos] = useState(false);
  const avisos = avisosDe(documento);
  const visibles = todos || avisos.length <= A_LA_VISTA + 1 ? avisos : avisos.slice(0, A_LA_VISTA);
  const arreglar = (arreglo: NonNullable<Aviso['arreglo']>) => {
    if (corregir(evento.almacen, arreglo)) avisarCambio(evento.almacen, t.arreglo.hecho);
    else mostrarAviso(t.arreglo.sinLugar);
  };
  return (
    <Lista titulo={t.avisos}>
      {visibles.map(({ clave, nivel, texto, ids, arreglo }) => {
        const [Icono, color] = ICONOS[nivel];
        return (
          <div key={clave}>
            <button
              type="button"
              onClick={() => { alIr(ids); }}
              className="flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-left -outline-offset-2 active:bg-relleno"
            >
              <Icono size={20} strokeWidth={1.75} className={`shrink-0 ${color}`} aria-hidden />
              <span className="min-w-0 grow"><span className="sr-only">{t.niveles[nivel]}: </span>{texto}</span>
              <ChevronRight size={18} className="-mr-1 shrink-0 text-texto2" aria-hidden />
            </button>
            {arreglo && (
              <div className="grid px-4 pb-3">
                <Boton onClick={() => { arreglar(arreglo); }}>{t.arreglo[arreglo.que]}</Boton>
              </div>
            )}
          </div>
        );
      })}
      {visibles.length < avisos.length && (
        <Fila etiqueta={t.verMas(avisos.length - visibles.length)} abre alTocar={() => { setTodos(true); }} />
      )}
      {avisos.length === 0 && <p className="px-4 py-3 text-texto2">{t.sinAvisos}</p>}
    </Lista>
  );
}
