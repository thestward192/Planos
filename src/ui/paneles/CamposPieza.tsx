import type { DefPieza } from '../../catalogo/contrato';
import type { CambiosPieza } from '../../estado/acciones';
import type { Pieza } from '../../dominio/tipos';
import { textoDeCampo } from '../../textos/campos';
import { textos } from '../../textos/es';
import { Cantidad } from '../base/Cantidad';
import { Interruptor } from '../base/Interruptor';
import { Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { Opciones } from '../base/Opciones';

const t = textos.editar;

interface Props {
  def: DefPieza;
  pieza: Pieza;
  /** Con `clave`, los cambios seguidos de un deslizador son un solo paso. */
  alCambiar: (cambios: Pick<CambiosPieza, 'medidas' | 'estilo' | 'opciones' | 'asientos'>, clave?: string) => void;
  alTerminar: () => void;
}

/** Medidas, sillas y estilo de una pieza. Sale de lo que declara el catálogo: un campo nuevo aparece sin tocar esto. */
export function CamposPieza({ def, pieza, alCambiar, alTerminar }: Props) {
  // Las que caben según la pieza: se le piden de más y ella pone su límite.
  const { asientos } = pieza;
  const caben = asientos && def.asientos ? def.asientos({ ...pieza, asientos: { ...asientos, cantidad: 9999 } }).length : 0;

  return (
    <>
      {Object.keys(def.medidas).length > 0 && (
        <Lista titulo={t.medidas}>
          {Object.entries(def.medidas).map(([clave, m]) => (
            <Medida
              key={clave}
              etiqueta={textoDeCampo('medidas', clave)}
              valor={pieza.medidas[clave] ?? m.base}
              min={m.min}
              max={m.max}
              paso={m.paso}
              unidad={m.unidad}
              alCambiar={(valor) => { alCambiar({ medidas: { [clave]: valor } }, clave); }}
              alTerminar={alTerminar}
            />
          ))}
        </Lista>
      )}

      {asientos && caben > 0 && (
        <Lista titulo={t.sillas} pie={t.sillasQueCaben(caben)}>
          <Cantidad
            etiqueta={t.sillas}
            valor={Math.min(asientos.cantidad, caben)}
            min={0}
            max={caben}
            alCambiar={(cantidad) => { alCambiar({ asientos: { cantidad } }); }}
          />
        </Lista>
      )}

      {Object.keys({ ...def.estilos, ...def.opciones }).length > 0 && (
        <Lista titulo={t.estilo}>
          {Object.entries(def.estilos).map(([clave, valores]) => (
            <Opciones
              key={clave}
              etiqueta={textoDeCampo('estilos', clave)}
              valor={pieza.estilo[clave] ?? valores[0]}
              opciones={valores.map((valor) => ({
                valor,
                texto: textoDeCampo('valores', valor),
                colores: def.muestras?.[clave]?.[valor],
              }))}
              alCambiar={(valor) => { alCambiar({ estilo: { [clave]: valor } }); }}
            />
          ))}
          {Object.entries(def.opciones).map(([clave, inicial]) => (
            <Interruptor
              key={clave}
              etiqueta={textoDeCampo('opciones', clave)}
              activo={pieza.opciones[clave] ?? inicial}
              alCambiar={(activo) => { alCambiar({ opciones: { [clave]: activo } }); }}
            />
          ))}
        </Lista>
      )}
    </>
  );
}
