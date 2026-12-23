import { textos } from '../textos/es';
import { Boton } from './base/Boton';
import { HojaInferior } from './base/HojaInferior';
import type { GuardadoEnPantalla } from './useGuardado';

const t = textos.guardado;

/** Lo que impide guardar, con salidas que no pierden nada sin avisar. */
export function PreguntaGuardado({ guardado, alExportar }: { guardado: GuardadoEnPantalla; alExportar: () => void }) {
  const { estado } = guardado;
  const caso = estado === 'cambio' || estado === 'eliminado' ? estado : 'error';
  return (
    <HojaInferior titulo={t[caso].titulo} abierta={guardado.preguntando} alCerrar={guardado.dejarDePreguntar}>
      <p className="text-texto2">{t[caso].pie}</p>
      <div className="grid gap-3">
        {caso === 'error'
          ? <Boton tipo="principal" onClick={alExportar}>{textos.proyectos.exportar}</Boton>
          : <Boton tipo="principal" onClick={() => { void guardado.guardarCopia(); }}>{t.guardarCopia}</Boton>}
        {caso === 'cambio'
          ? <Boton tipo="peligro" onClick={() => { void guardado.abrirLoNuevo(); }}>{t.abrirLoNuevo}</Boton>
          : <Boton tipo="peligro" onClick={guardado.salirSinGuardar}>{t.salirSinGuardar}</Boton>}
      </div>
    </HojaInferior>
  );
}
