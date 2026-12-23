import { useEffect, useState } from 'react';
import { type Abierto, abrir } from '../estado/proyectos';
import { textos } from '../textos/es';
import { descargar } from './archivos';
import { mostrarAviso } from './base/avisoActual';
import { Boton } from './base/Boton';
import Editor from './Editor';
import { irALista } from './ruta';

const t = textos.proyectos;

/** Lee un proyecto guardado y lo abre en el editor. Si no se puede, lo explica sin borrar nada. */
export default function Proyecto({ id }: { id: string }) {
  const [abierto, setAbierto] = useState<Abierto | { estado: 'cargando' | 'error' }>({ estado: 'cargando' });

  useEffect(() => {
    let cerrado = false;
    abrir(id, t.recuperado).then((r) => {
      if (cerrado) return;
      setAbierto(r);
      if (r.estado === 'listo' && r.recuperado !== undefined) mostrarAviso(t.seRecupero(r.recuperado));
    }).catch((error: unknown) => {
      console.warn(error);
      if (!cerrado) setAbierto({ estado: 'error' });
    });
    return () => { cerrado = true; };
  }, [id]);

  if (abierto.estado === 'listo') return <Editor documento={abierto.documento} revision={abierto.revision} />;
  if (abierto.estado === 'cargando') {
    return <p role="status" className="grid min-h-dvh place-items-center p-4 text-center">{textos.escena.cargando}</p>;
  }
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4 text-center">
      <p role="alert">{t.noSeAbrio[abierto.estado]}</p>
      <Boton tipo="principal" onClick={irALista}>{t.volver}</Boton>
      {abierto.estado === 'danado' && (
        <Boton onClick={() => { descargar(t.titulo, abierto.texto); }}>{t.descargarDanado}</Boton>
      )}
    </main>
  );
}
