import { useState } from 'react';
import type { DefPieza } from '../../catalogo/contrato';
import { piezaDeCatalogo } from '../../catalogo/indice';
import type { Pieza } from '../../dominio/tipos';

/** Imagen de la pieza, hecha con `npm run miniaturas`. Si falta, su dibujo visto desde arriba. */
export function Miniatura({ def, grande = false }: { def: DefPieza; grande?: boolean }) {
  const [falta, setFalta] = useState(false);
  const tamano = grande ? 'size-20' : 'size-12';
  if (falta) return <DesdeArriba def={def} tamano={tamano} />;
  return (
    <img
      src={`${import.meta.env.BASE_URL}miniaturas/${def.tipo}.webp`}
      alt=""
      draggable={false}
      onError={() => { setFalta(true); }}
      className={`${tamano} shrink-0 rounded-lg ${grande ? '' : 'bg-relleno'} object-contain`}
    />
  );
}

function DesdeArriba({ def, tamano }: { def: DefPieza; tamano: string }) {
  const pieza: Pieza = {
    ...piezaDeCatalogo(def.tipo),
    id: '', codigo: '', clase: 'pieza', padre: null, giro: 0, bloqueado: false, oculto: false,
  };
  const { forma } = (def.choque ?? def.huella)(pieza);
  const [ancho, fondo] = forma.t === 'rect' ? [forma.ancho, forma.fondo] : [forma.radio * 2, forma.radio * 2];
  const lado = Math.max(ancho, fondo) * 1.15;
  const sillas = def.familia === 'asientos' ? [] : (def.asientos?.(pieza) ?? []);
  const { diametro } = pieza.medidas;
  const cuerpo = sillas.length > 0 && diametro ? diametro / 2 : ancho / 2;
  return (
    <svg
      aria-hidden
      viewBox={`${String(-lado / 2)} ${String(-lado / 2)} ${String(lado)} ${String(lado)}`}
      className={`${tamano} shrink-0 rounded-lg bg-relleno fill-apagado`}
    >
      {forma.t === 'rect' ? (
        <rect x={-ancho / 2} y={-fondo / 2} width={ancho} height={fondo} rx={lado * 0.04} />
      ) : (
        <circle r={cuerpo} />
      )}
      {sillas.map(({ x, z }, i) => <circle key={i} cx={x} cy={z} r={0.22} className="fill-texto2" />)}
    </svg>
  );
}
