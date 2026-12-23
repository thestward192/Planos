import { useStore } from 'zustand';
import { TERRENO, terrenoConMedidas } from '../../dominio/contorno';
import { rectanguloDe } from '../../dominio/geometria';
import { horaATexto, textoAHora } from '../../dominio/hora';
import type { Evento } from '../../estado/evento';
import { textos } from '../../textos/es';
import { CampoTexto } from '../base/CampoTexto';
import { Deslizador } from '../base/Deslizador';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';
import { FormaTerreno } from './FormaTerreno';
import { ReglasLugar } from './ReglasLugar';

const t = textos.editar;

interface Props {
  evento: Evento;
  alElegir: (ids: string[]) => void;
  /** Se va a ajustar el terreno en el plano. */
  alAjustar: () => void;
  /** Cambió el tamaño del terreno: hay que volver a encuadrar el plano. */
  alCambiarTerreno: () => void;
}

/** Lo que se edita sin nada seleccionado: el evento, su terreno, la hora y la lista de piezas. */
export function EditarLugar({ evento, alElegir, alAjustar, alCambiarTerreno }: Props) {
  const { almacen } = evento;
  const { nombre, terreno, ambiente, objetos, orden, reglas } = useStore(almacen, (s) => s.documento);
  const { cambiarDocumento, cerrarGrupo } = almacen.getState();
  const caja = rectanguloDe(terreno.contorno);
  const hora = horaATexto(ambiente.hora);

  const cambiarTerreno = (medidas: { ancho?: number; fondo?: number }) => {
    const contorno = terrenoConMedidas(terreno.contorno, medidas);
    if (contorno) cambiarDocumento({ terreno: { ...terreno, contorno } }, { grupo: 'terreno' });
  };
  const ponerHora = (nueva: number) => {
    cambiarDocumento({ ambiente: { ...ambiente, hora: nueva } }, { grupo: 'hora' });
  };
  const terminarTerreno = () => {
    cerrarGrupo();
    alCambiarTerreno();
  };

  const [ancho, fondo] = caja ? [caja.maxX - caja.minX, caja.maxZ - caja.minZ] : [0, 0];
  const limites = { ...TERRENO, alTerminar: terminarTerreno };
  return (
    <>
      <Lista titulo={t.lugar}>
        <CampoTexto
          etiqueta={t.nombre}
          valor={nombre}
          alCambiar={(nuevo) => { cambiarDocumento({ nombre: nuevo }); }}
        />
        {caja && <Medida etiqueta={t.ancho} valor={ancho} {...limites} alCambiar={(n) => { cambiarTerreno({ ancho: n }); }} />}
        {caja && <Medida etiqueta={t.fondo} valor={fondo} {...limites} alCambiar={(n) => { cambiarTerreno({ fondo: n }); }} />}
        <div className="px-4">
          <label className="flex min-h-11 items-center gap-3">
            <span className="grow py-2">{t.hora}</span>
            <input
              type="time"
              value={hora}
              onChange={(e) => {
                const leida = textoAHora(e.currentTarget.value);
                if (leida !== null) ponerHora(leida);
              }}
              onBlur={cerrarGrupo}
              className="h-8 rounded-lg bg-relleno px-2"
            />
          </label>
          <Deslizador
            etiqueta={t.hora}
            valor={ambiente.hora}
            min={0}
            max={23.75}
            paso={0.25}
            texto={hora}
            alCambiar={ponerHora}
            alTerminar={cerrarGrupo}
          />
        </div>
      </Lista>
      <FormaTerreno evento={evento} alAjustar={alAjustar} />
      <Lista titulo={t.piezas}>
        {orden.map((id) => {
          const objeto = objetos[id];
          // Lo que está dentro de una sección se ve al abrirla
          if (!objeto || objeto.padre !== null) return null;
          return <Fila key={id} etiqueta={objeto.nombre} valor={objeto.codigo} abre alTocar={() => { alElegir([id]); }} />;
        })}
        {orden.length === 0 && <p className="px-4 py-3 text-texto2">{t.sinPiezas}</p>}
      </Lista>
      <ReglasLugar evento={evento} reglas={reglas} />
    </>
  );
}
