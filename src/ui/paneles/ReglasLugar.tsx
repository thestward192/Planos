import type { Reglas } from '../../dominio/tipos';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { Lista } from '../base/Lista';
import { Medida } from '../base/Medida';

const t = textos.resumen.reglas;
/** Solo las que ya cambian algo. */
const LIMITES = {
  personasPorM2: { min: 0.5, max: 4, paso: 0.1, unidad: '' },
  pasilloMesas: { min: 0, max: 3, paso: 0.1, unidad: 'm' },
  pasilloPrincipal: { min: 0, max: 5, paso: 0.1, unidad: 'm' },
  distanciaEscenario: { min: 0, max: 10, paso: 0.25, unidad: 'm' },
} as const;

/** Con qué valores se calcula el aforo de pie y se avisa de pasillos y distancias. */
export function ReglasLugar({ evento, reglas }: { evento: Evento; reglas: Reglas }) {
  const { cambiarDocumento, cerrarGrupo } = evento.almacen.getState();
  return (
    <Lista titulo={t.titulo} pie={t.pie}>
      {(Object.keys(LIMITES) as (keyof typeof LIMITES)[]).map((clave) => (
        <Medida
          key={clave}
          etiqueta={t[clave]}
          valor={reglas[clave]}
          {...LIMITES[clave]}
          max={Math.max(LIMITES[clave].max, reglas[clave])}
          alCambiar={(n) => { cambiarDocumento({ reglas: { ...reglas, [clave]: n } }, { grupo: `regla:${clave}` }); }}
          alTerminar={cerrarGrupo}
        />
      ))}
    </Lista>
  );
}
