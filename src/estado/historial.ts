import { applyPatches, enablePatches, produceWithPatches, type Patch } from 'immer';
import type { Documento } from '../dominio/tipos';

enablePatches();

export type Receta = (doc: Documento) => void;

interface Paso {
  hacer: Patch[];
  deshacer: Patch[];
}

interface GrupoAbierto {
  clave: string;
  paso: Paso;
  /** Documento antes del grupo, para descartarlo si al final nada cambió. */
  inicio: Documento;
}

const LIMITE = 100;
const rutas = (parches: Patch[]) => parches.map((p) => p.path.join('/')).sort().join('|');
const soloReemplaza = (paso: Paso) =>
  [...paso.hacer, ...paso.deshacer].every((p) => p.op === 'replace');

/** Une dos pasos seguidos. Si tocan lo mismo (un deslizador), no acumula parches. */
function unir(a: Paso, b: Paso): Paso {
  if (soloReemplaza(a) && soloReemplaza(b) && rutas(a.hacer) === rutas(b.hacer)) {
    return { hacer: b.hacer, deshacer: a.deshacer };
  }
  return { hacer: [...a.hacer, ...b.hacer], deshacer: [...b.deshacer, ...a.deshacer] };
}

/** Pasos de deshacer y rehacer. No guarda el documento: recibe el actual y devuelve el nuevo. */
export function crearHistorial() {
  let hechos: Paso[] = [];
  let deshechos: Paso[] = [];
  let grupo: GrupoAbierto | null = null;

  function cerrarGrupo(actual: Documento) {
    const cerrado = grupo;
    grupo = null;
    if (cerrado && JSON.stringify(cerrado.inicio) === JSON.stringify(actual)) {
      hechos = hechos.filter((paso) => paso !== cerrado.paso);
    }
  }

  return {
    /** `revisar` puede lanzar un error: en ese caso no se guarda nada. */
    aplicar(
      actual: Documento,
      receta: Receta,
      revisar: (nuevo: Documento, parches: Patch[]) => void,
      clave?: string,
    ): Documento {
      const [nuevo, hacer, deshacer] = produceWithPatches(actual, (doc: Documento) => {
        receta(doc);
      });
      if (hacer.length === 0) return actual;
      revisar(nuevo, hacer);

      if (grupo && grupo.clave !== clave) cerrarGrupo(actual);
      const paso: Paso = { hacer, deshacer };
      if (grupo) {
        const unido = unir(grupo.paso, paso);
        hechos[hechos.length - 1] = unido;
        grupo.paso = unido;
      } else {
        hechos = [...hechos, paso].slice(-LIMITE);
        if (clave !== undefined) grupo = { clave, paso, inicio: actual };
      }
      deshechos = [];
      return nuevo;
    },
    cerrarGrupo,
    deshacer(actual: Documento): Documento {
      cerrarGrupo(actual);
      const paso = hechos.pop();
      if (!paso) return actual;
      deshechos.push(paso);
      return applyPatches(actual, paso.deshacer);
    },
    rehacer(actual: Documento): Documento {
      cerrarGrupo(actual);
      const paso = deshechos.pop();
      if (!paso) return actual;
      hechos.push(paso);
      return applyPatches(actual, paso.hacer);
    },
    vaciar() {
      hechos = [];
      deshechos = [];
      grupo = null;
    },
    estado: () => ({ puedeDeshacer: hechos.length > 0, puedeRehacer: deshechos.length > 0 }),
  };
}
