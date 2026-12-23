import { createStore } from 'zustand/vanilla';
import type { Documento } from '../dominio/tipos';
import type { AlmacenVivo } from './almacen';
import type { Guardado } from './proyectos';

export type EstadoGuardado = 'guardado' | 'pendiente' | 'guardando' | 'error' | 'cambio' | 'eliminado';

/** Lo que necesita de afuera. Las pruebas le pasan uno en memoria. */
export interface Deposito {
  guardar(documento: Documento, base: number): Promise<Guardado>;
  leer(id: string): Promise<{ documento: Documento; revision: number } | null>;
  copiar(documento: Documento): Promise<unknown>;
  vigilar(id: string, alCambiar: (revision: number) => void): () => void;
  ponerRescate(documento: Documento, revision: number): boolean;
  borrarRescate(id: string): void;
}

interface Entrada {
  almacen: AlmacenVivo;
  revision: number;
  deposito: Deposito;
  /** Después de cada guardado. */
  alGuardar?: () => void;
  /** Llegaron cambios de otra pestaña y aquí no había nada sin guardar. */
  alActualizar?: () => void;
}

const RETRASO = 800;
const REINTENTO = 5000;

/** Guarda solo, un momento después del último cambio. Nunca escribe encima de lo que guardó otra pestaña. */
export function crearGuardado({ almacen, revision: inicial, deposito, alGuardar, alActualizar }: Entrada) {
  const estado = createStore<{ estado: EstadoGuardado }>(() => ({ estado: 'guardado' }));
  const poner = (nuevo: EstadoGuardado) => { estado.setState({ estado: nuevo }); };
  const actual = () => almacen.getState().documento;
  let revision = inicial;
  let guardado = actual();
  let reloj: ReturnType<typeof setTimeout> | undefined;
  let enCurso: Promise<void> | null = null;
  let hayRescate = false;

  const falta = () => actual() !== guardado;
  const enPausa = () => ['cambio', 'eliminado'].includes(estado.getState().estado);
  const programar = (espera: number) => {
    clearTimeout(reloj);
    reloj = setTimeout(() => { void guardarYa(); }, espera);
  };

  async function escribir() {
    const documento = actual();
    poner('guardando');
    try {
      const r = await deposito.guardar(documento, revision);
      if (!r.ok) {
        poner(r.motivo);
        return;
      }
      revision = r.revision;
      guardado = documento;
      if (hayRescate) deposito.borrarRescate(documento.id);
      hayRescate = false;
      poner(falta() ? 'pendiente' : 'guardado');
      alGuardar?.();
    } catch (error) {
      console.warn(error);
      poner('error');
      programar(REINTENTO);
    }
  }

  /** Guarda lo que falte sin esperar. Da el estado en que quedó. */
  async function guardarYa(): Promise<EstadoGuardado> {
    clearTimeout(reloj);
    while (enCurso) await enCurso;
    if (falta() && !enPausa()) {
      enCurso = escribir().finally(() => { enCurso = null; });
      await enCurso;
    }
    return estado.getState().estado;
  }

  /** Trae lo guardado por otra pestaña. Lo de aquí se pierde: solo si no falta nada o si la persona lo pidió. */
  async function traer(aunqueFalte: boolean): Promise<boolean> {
    const nuevo = await deposito.leer(actual().id);
    if (!nuevo || (!aunqueFalte && (falta() || enCurso || nuevo.revision <= revision))) return false;
    clearTimeout(reloj);
    revision = nuevo.revision;
    guardado = nuevo.documento;
    almacen.getState().abrir(nuevo.documento);
    guardado = actual();
    poner('guardado');
    return true;
  }

  return {
    estado,
    guardarYa,
    abrirLoNuevo: () => traer(true),
    /** Empieza a guardar solo. Da cómo terminar. */
    conectar() {
      const dejar = almacen.subscribe((nuevo, viejo) => {
        if (nuevo.documento === viejo.documento || enPausa()) return;
        if (!falta()) {
          clearTimeout(reloj);
          if (!enCurso) poner('guardado');
          return;
        }
        if (!enCurso) poner('pendiente');
        programar(RETRASO);
      });
      const dejarDeVigilar = deposito.vigilar(actual().id, (otra) => {
        if (otra <= revision || falta() || enCurso) return;
        void traer(false).then((vino) => { if (vino) alActualizar?.(); }, console.warn);
      });
      return () => {
        dejar();
        dejarDeVigilar();
        void guardarYa().then(async (como) => {
          clearTimeout(reloj);
          if (!falta()) return;
          // Salió sin resolverlo: lo suyo queda en otro proyecto, o como rescate si no se puede guardar
          if (como === 'error') deposito.ponerRescate(actual(), revision);
          else await deposito.copiar(actual());
        }).catch(console.warn);
      };
    },
    /** La página se está cerrando: no alcanza el tiempo para la base de datos. */
    rescatar() {
      if (falta()) hayRescate = deposito.ponerRescate(actual(), revision) || hayRescate;
    },
    /** La persona decidió no conservar lo que falta. */
    descartar() {
      clearTimeout(reloj);
      guardado = actual();
      poner('guardado');
    },
  };
}

export type GuardadoVivo = ReturnType<typeof crearGuardado>;
