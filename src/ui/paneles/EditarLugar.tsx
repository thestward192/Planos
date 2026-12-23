import { useStore } from 'zustand';
import { contornoRectangular } from '../../dominio/documentoNuevo';
import { rectanguloDe } from '../../dominio/geometria';
import { horaATexto, textoAHora } from '../../dominio/hora';
import type { AlmacenVivo } from '../../estado/almacen';
import { textos } from '../../textos/es';
import { CampoTexto } from '../base/CampoTexto';
import { Deslizador } from '../base/Deslizador';
import { Fila, Lista } from '../base/Lista';
import { Medida } from '../base/Medida';

const t = textos.editar;

interface Props {
  almacen: AlmacenVivo;
  alElegir: (ids: string[]) => void;
  /** Cambió el tamaño del terreno: hay que volver a encuadrar el plano. */
  alCambiarTerreno: () => void;
}

/** Lo que se edita sin nada seleccionado: el evento, su terreno, la hora y la lista de piezas. */
export function EditarLugar({ almacen, alElegir, alCambiarTerreno }: Props) {
  const { nombre, terreno, ambiente, objetos, orden } = useStore(almacen, (s) => s.documento);
  const { cambiarDocumento, cerrarGrupo } = almacen.getState();
  const caja = rectanguloDe(terreno.contorno);
  const hora = horaATexto(ambiente.hora);

  const cambiarTerreno = (ancho: number, fondo: number) => {
    if (!caja) return;
    const centro = { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2 };
    const contorno = contornoRectangular(ancho, fondo).map((p) => ({ x: p.x + centro.x, z: p.z + centro.z }));
    cambiarDocumento({ terreno: { ...terreno, contorno } }, { grupo: 'terreno' });
  };
  const ponerHora = (nueva: number) => {
    cambiarDocumento({ ambiente: { ...ambiente, hora: nueva } }, { grupo: 'hora' });
  };
  const terminarTerreno = () => {
    cerrarGrupo();
    alCambiarTerreno();
  };

  const [ancho, fondo] = caja ? [caja.maxX - caja.minX, caja.maxZ - caja.minZ] : [0, 0];
  const limites = { min: 5, max: 200, paso: 0.5, alTerminar: terminarTerreno };
  return (
    <>
      <Lista titulo={t.lugar} {...(!caja && { pie: t.terrenoLibre })}>
        <CampoTexto
          etiqueta={t.nombre}
          valor={nombre}
          alCambiar={(nuevo) => { cambiarDocumento({ nombre: nuevo }); }}
        />
        {caja && <Medida etiqueta={t.ancho} valor={ancho} {...limites} alCambiar={(n) => { cambiarTerreno(n, fondo); }} />}
        {caja && <Medida etiqueta={t.fondo} valor={fondo} {...limites} alCambiar={(n) => { cambiarTerreno(ancho, n); }} />}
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
      <Lista titulo={t.piezas}>
        {orden.map((id) => {
          const objeto = objetos[id];
          if (objeto?.clase !== 'pieza') return null;
          return <Fila key={id} etiqueta={objeto.nombre} valor={objeto.codigo} abre alTocar={() => { alElegir([id]); }} />;
        })}
        {orden.length === 0 && <p className="px-4 py-3 text-texto2">{t.sinPiezas}</p>}
      </Lista>
    </>
  );
}
