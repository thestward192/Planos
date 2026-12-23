import type { DefPieza } from '../../catalogo/contrato';
import { piezaDeCatalogo } from '../../catalogo/indice';
import type { Pieza } from '../../dominio/tipos';

/** Dibujo de la pieza vista desde arriba, a partir de su huella y sus sillas. Sirve para cualquier pieza. */
export function Miniatura({ def }: { def: DefPieza }) {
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
      className="size-12 shrink-0 rounded-lg bg-relleno fill-apagado"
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
