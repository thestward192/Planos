import { Plus, Upload } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { documentoNuevo } from '../dominio/documentoNuevo';
import {
  crear, duplicar, eliminar, type Ficha, leerTexto, limpiarEliminados, recuperar, renombrar, vigilarLista,
} from '../estado/proyectos';
import { textos } from '../textos/es';
import { descargar, importar } from './archivos';
import { mostrarAviso } from './base/avisoActual';
import { Boton } from './base/Boton';
import { HojaInferior } from './base/HojaInferior';
import { irAProyecto } from './ruta';
import { TarjetaProyecto } from './TarjetaProyecto';

const t = textos.proyectos;

/** "Evento nuevo", o "Evento nuevo 2" si ya hay uno. */
function nombreLibre(base: string, fichas: readonly Ficha[]): string {
  const usados = new Set(fichas.map((f) => f.nombre));
  let nombre = base;
  for (let n = 2; usados.has(nombre); n++) nombre = `${base} ${String(n)}`;
  return nombre;
}

/** Hace algo con un proyecto y, si falla, lo dice. */
const intentar = (accion: Promise<unknown>) => {
  accion.catch((error: unknown) => {
    console.warn(error);
    mostrarAviso(t.noSePudo);
  });
};

/** Pantalla de inicio: los proyectos guardados en este equipo. */
export function Proyectos() {
  const [fichas, setFichas] = useState<Ficha[] | null>(null);
  const [falla, setFalla] = useState(false);
  const [renombrando, setRenombrando] = useState<Ficha | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    limpiarEliminados().catch(console.warn);
    return vigilarLista(setFichas, (error) => {
      console.warn(error);
      setFalla(true);
      setFichas([]);
    });
  }, []);

  const nuevo = async () => {
    irAProyecto(await crear(documentoNuevo({ nombre: nombreLibre(t.nuevoNombre, fichas ?? []) })));
  };
  const ejemplo = async () => {
    // Trae el catálogo: solo se carga si lo piden
    const { almacenDeEjemplo } = await import('../estado/ejemplo');
    const { documento } = almacenDeEjemplo().getState();
    irAProyecto(await crear({ ...documento, nombre: nombreLibre(documento.nombre, fichas ?? []) }));
  };
  const copiar = async ({ id, nombre }: Ficha) => {
    const leido = await duplicar(id, nombreLibre(t.copiaDe(nombre), fichas ?? []));
    if (!leido?.ok) mostrarAviso(t.noSeAbrio.danado);
  };
  const exportar = async ({ id, nombre }: Ficha) => {
    const texto = await leerTexto(id);
    if (texto === null) mostrarAviso(t.noSePudo);
    else descargar(nombre, texto);
  };
  const quitar = async ({ id, nombre }: Ficha) => {
    await eliminar(id);
    mostrarAviso(t.eliminado(nombre), () => { intentar(recuperar(id)); });
  };
  const ponerNombre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dato = new FormData(e.currentTarget).get('nombre');
    const nombre = typeof dato === 'string' ? dato.trim() : '';
    if (renombrando && nombre && nombre !== renombrando.nombre) intentar(renombrar(renombrando.id, nombre));
    setRenombrando(null);
  };

  return (
    <main className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="grow text-titulo font-bold">{t.titulo}</h2>
        <Boton icono={Upload} onClick={() => { archivo.current?.click(); }}>{t.importar}</Boton>
        <Boton tipo="principal" icono={Plus} onClick={() => { intentar(nuevo()); }}>{t.nuevo}</Boton>
        <input
          ref={archivo}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label={t.importar}
          onChange={(e) => {
            const [elegido] = e.currentTarget.files ?? [];
            // Vacío, para poder elegir el mismo archivo otra vez
            if (elegido) void importar(elegido);
            e.currentTarget.value = '';
          }}
        />
      </header>
      {falla && <p role="alert" className="text-error">{t.sinGuardado}</p>}
      {fichas?.length === 0 && (
        <div className="grid justify-items-center gap-4 rounded-xl bg-tarjeta px-4 py-12 text-center">
          <p className="text-texto2">{t.vacio}</p>
          <Boton onClick={() => { intentar(ejemplo()); }}>{t.verEjemplo}</Boton>
        </div>
      )}
      <ul aria-label={t.titulo} className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
        {fichas?.map((ficha) => (
          <TarjetaProyecto
            key={ficha.id}
            ficha={ficha}
            alAbrir={() => { irAProyecto(ficha.id); }}
            alRenombrar={() => { setRenombrando(ficha); }}
            alDuplicar={() => { intentar(copiar(ficha)); }}
            alExportar={() => { intentar(exportar(ficha)); }}
            alEliminar={() => { intentar(quitar(ficha)); }}
          />
        ))}
      </ul>
      {fichas !== null && fichas.length > 0 && <p className="text-sm text-texto2">{t.dondeEstan}</p>}
      <HojaInferior titulo={t.renombrar} abierta={renombrando !== null} alCerrar={() => { setRenombrando(null); }}>
        <form onSubmit={ponerNombre} className="grid gap-3">
          <input
            name="nombre"
            aria-label={textos.editar.nombre}
            defaultValue={renombrando?.nombre}
            maxLength={80}
            autoComplete="off"
            required
            className="min-h-11 rounded-xl bg-tarjeta px-4"
          />
          <Boton tipo="principal" type="submit">{t.guardarNombre}</Boton>
        </form>
      </HojaInferior>
    </main>
  );
}
