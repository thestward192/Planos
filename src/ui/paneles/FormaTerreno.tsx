import { Trash2 } from 'lucide-react';
import { useStore } from 'zustand';
import { contornoDeCaja, quitarVertice } from '../../dominio/contorno';
import { cajaDe, rectanguloDe } from '../../dominio/geometria';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { mostrarAviso } from '../base/avisoActual';
import { Boton } from '../base/Boton';
import { Interruptor } from '../base/Interruptor';
import { Lista } from '../base/Lista';
import { Segmentado } from '../base/Segmentado';

const t = textos.terreno;
const FORMAS = (['rectangular', 'libre'] as const).map((valor) => ({ valor, texto: t.formas[valor] }));

/** Quita la esquina elegida, si la forma lo permite. */
export function quitarEsquina({ almacen, sesion }: Evento) {
  const { vertice } = sesion.getState();
  const { documento, cambiarDocumento } = almacen.getState();
  if (vertice === null) return;
  const contorno = quitarVertice(documento.terreno.contorno, vertice);
  if (contorno) cambiarDocumento({ terreno: { ...documento.terreno, contorno } });
  else mostrarAviso(t.noSeQuita);
}

interface Props {
  evento: Evento;
  /** El ajuste se hace en el plano: hay que mostrarlo. */
  alAjustar: () => void;
}

/** Forma del terreno: rectangular o libre, y el ajuste con puntos en el plano. */
export function FormaTerreno({ evento, alAjustar }: Props) {
  const { almacen, sesion } = evento;
  const terreno = useStore(almacen, (s) => s.documento.terreno);
  const modo = useStore(sesion, (s) => s.terreno);
  const vertice = useStore(sesion, (s) => s.vertice);
  const { ponerTerreno } = sesion.getState();
  const esRectangulo = rectanguloDe(terreno.contorno) !== null;
  const forma = esRectangulo && modo !== 'esquinas' ? 'rectangular' : 'libre';

  const ajustar = (nuevo: typeof modo) => {
    ponerTerreno(nuevo);
    if (nuevo) alAjustar();
  };
  const elegirForma = (nueva: 'rectangular' | 'libre') => {
    if (nueva === 'rectangular' && !esRectangulo) {
      const { minX, maxX, minZ, maxZ } = cajaDe(terreno.contorno);
      const contorno = contornoDeCaja({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 }, maxX - minX, maxZ - minZ);
      almacen.getState().cambiarDocumento({ terreno: { ...terreno, contorno } });
    }
    ajustar(nueva === 'libre' ? 'esquinas' : 'estirar');
  };

  return (
    <Lista titulo={t.titulo} pie={modo === null ? t.pie : t.ayuda[esRectangulo && modo === 'estirar' ? 'estirar' : 'esquinas']}>
      <div className="p-2">
        <Segmentado nombre={t.titulo} opciones={FORMAS} valor={forma} alCambiar={elegirForma} />
      </div>
      <Interruptor
        etiqueta={t.ajustar}
        activo={modo !== null}
        alCambiar={(activo) => { ajustar(activo ? (esRectangulo ? 'estirar' : 'esquinas') : null); }}
      />
      {vertice !== null && (
        <div className="grid p-2">
          <Boton tipo="peligro" icono={Trash2} onClick={() => { quitarEsquina(evento); }}>{t.quitarEsquina}</Boton>
        </div>
      )}
    </Lista>
  );
}
