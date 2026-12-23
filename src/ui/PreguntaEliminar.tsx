import { useStore } from 'zustand';
import type { Evento } from '../estado/evento';
import { textos } from '../textos/es';
import { eliminarYAvisar } from './acciones';
import { Boton } from './base/Boton';
import { HojaInferior } from './base/HojaInferior';

const t = textos.seccion;

/** Al eliminar una sección con mesas: ¿se van con ella o quedan sueltas? */
export function PreguntaEliminar({ evento }: { evento: Evento }) {
  const abierta = useStore(evento.sesion, (s) => s.porEliminar);
  const cerrar = () => { evento.sesion.getState().preguntarEliminar(false); };
  const eliminar = (hijos: 'borrar' | 'soltar') => {
    cerrar();
    eliminarYAvisar(evento, hijos);
  };
  return (
    <HojaInferior titulo={t.preguntaEliminar} abierta={abierta} alCerrar={cerrar}>
      <p className="text-texto2">{t.preguntaEliminarPie}</p>
      <div className="grid gap-3">
        <Boton onClick={() => { eliminar('soltar'); }}>{t.dejarMesas}</Boton>
        <Boton tipo="peligro" onClick={() => { eliminar('borrar'); }}>{t.eliminarTodo}</Boton>
      </div>
    </HojaInferior>
  );
}
