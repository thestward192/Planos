import {
  agregarVertice, contornoDeCaja, contornoValido, ladosMedidos, moverVertice, TERRENO,
} from '../dominio/contorno';
import { ajustarMedida, estirarRectangulo, giroHacia, type Limite } from '../dominio/estirar';
import { aSuPadre, cajaDe, type Lugar, rectanguloDe } from '../dominio/geometria';
import { pegar, type Tramo } from '../dominio/imanes';
import type { Pieza, Punto } from '../dominio/tipos';
import type { AlmacenVivo } from '../estado/almacen';
import type { SesionViva } from '../estado/sesion';
import type { Agarre } from './agarres';
import { ajustarSeccion } from './ajusteSeccion';
import { PIXELES_IMAN } from './arrastre';
import type { Montado, Objetos } from './objetos';

export const GIRO = 15;

/** Lo que se ve mientras se ajusta, antes de guardarlo. */
export interface EnVivo {
  contorno?: Punto[];
  girando?: boolean;
  guias: Tramo[];
}

export interface Paso {
  /** Dónde está el puntero y cuánto se corrió desde que se agarró. Metros en el terreno. */
  punto: Punto;
  corrido: Punto;
  /** Alt: sin imán. Shift: conservar la proporción. */
  libre: boolean;
  proporcion: boolean;
  metrosPorPixel: number;
}

export interface Ajuste {
  mover: (paso: Paso) => EnVivo;
  guardar: () => void;
}

interface Entrada {
  objetos: Objetos;
  almacen: AlmacenVivo;
  sesion: SesionViva;
  alMover: () => void;
}

/**
 * Estirar y girar con los puntos de control. Como el arrastre, cambia solo la escena
 * y al soltar guarda una vez: es un solo paso de deshacer.
 */
export function crearAjustador({ objetos, almacen, sesion, alMover }: Entrada) {
  let actual: Ajuste | null = null;
  let vivo: EnVivo = { guias: [] };

  /** La medida cae en la cuadrícula, o en el paso de la pieza si es más fino. */
  const pasoDe = (paso: number, libre: boolean) => {
    const { iman } = sesion.getState();
    return libre || iman === 0 ? 0 : Math.min(iman, paso);
  };

  function dePieza({ def, pieza, lugar }: Montado, agarre: Agarre): Ajuste {
    const inicio: Lugar = { ...lugar };
    let nueva: Pieza = pieza;
    let donde = inicio;
    const limite = (clave: string, valor: number, libre: boolean): Limite => {
      const m = def.medidas[clave];
      return m ? { min: m.min, max: m.max, paso: pasoDe(m.paso, libre) } : { min: valor, max: valor, paso: 0 };
    };
    const mostrar = (medidas: Record<string, number>, lugarNuevo: Lugar) => {
      // Rehacer la pieza cuesta: solo si cambió de verdad
      if (Object.entries(medidas).every(([clave, valor]) => nueva.medidas[clave] === valor)) return;
      nueva = { ...pieza, medidas: { ...pieza.medidas, ...medidas } };
      donde = lugarNuevo;
      objetos.ponerPieza(nueva, donde);
    };
    const valorDe = (clave: string) => pieza.medidas[clave] ?? def.medidas[clave]?.base ?? 1;

    return {
      mover({ punto, corrido, libre, proporcion }) {
        if (agarre.t === 'giro') {
          donde = { ...inicio, giro: giroHacia(inicio, punto, pasoDe(GIRO, libre) === 0 ? 1 : GIRO) };
          objetos.ponerLugares([{ id: pieza.id, lugar: donde }]);
          return { guias: [], girando: true };
        }
        if (agarre.t === 'radio') {
          const antes = { x: punto.x - corrido.x, z: punto.z - corrido.z };
          const lejos = (p: Punto) => Math.hypot(p.x - inicio.x, p.z - inicio.z);
          const valor = valorDe('diametro');
          mostrar({ diametro: ajustarMedida(valor + 2 * (lejos(punto) - lejos(antes)), limite('diametro', valor, libre)) }, inicio);
        }
        if (agarre.t === 'lado') {
          const [ancho, fondo] = [valorDe('ancho'), valorDe('fondo')];
          const r = estirarRectangulo({ ancho, fondo, lugar: inicio }, agarre.lado, corrido, {
            ancho: limite('ancho', ancho, libre), fondo: limite('fondo', fondo, libre),
          }, proporcion);
          mostrar({ ...(def.medidas.ancho && { ancho: r.ancho }), ...(def.medidas.fondo && { fondo: r.fondo }) }, r.lugar);
        }
        return { guias: [] };
      },
      guardar() {
        const { documento, cambiarPieza, mover, cerrarGrupo } = almacen.getState();
        const grupo = { grupo: 'ajustar' };
        if (nueva !== pieza) cambiarPieza(pieza.id, { medidas: nueva.medidas }, grupo);
        if (donde !== inicio) {
          mover([{
            id: pieza.id,
            ...aSuPadre(documento.objetos, pieza.id, donde),
            giro: pieza.giro + donde.giro - inicio.giro,
          }], grupo);
        }
        cerrarGrupo();
      },
    };
  }

  function deTerreno(agarre: Agarre): Ajuste | null {
    const { terreno } = almacen.getState().documento;
    const caja = rectanguloDe(terreno.contorno);
    let contorno = terreno.contorno;
    let elegido: number | null = null;
    const guardar = () => {
      if (contorno !== terreno.contorno) almacen.getState().cambiarDocumento({ terreno: { ...terreno, contorno } });
      if (elegido !== null) sesion.getState().ponerVertice(elegido);
    };

    if (agarre.t === 'lado' && caja) {
      const inicio = {
        ancho: caja.maxX - caja.minX,
        fondo: caja.maxZ - caja.minZ,
        lugar: { x: (caja.minX + caja.maxX) / 2, z: (caja.minZ + caja.maxZ) / 2, giro: 0 },
      };
      return {
        mover({ corrido, libre, proporcion }) {
          const limite = { ...TERRENO, paso: pasoDe(TERRENO.paso, libre) };
          const r = estirarRectangulo(inicio, agarre.lado, corrido, { ancho: limite, fondo: limite }, proporcion);
          contorno = contornoDeCaja(r.lugar, r.ancho, r.fondo);
          return { contorno, guias: [] };
        },
        guardar,
      };
    }
    if (agarre.t !== 'vertice' && agarre.t !== 'medio') return null;

    const nace = agarre.t === 'medio';
    const indice = nace ? agarre.indice + 1 : agarre.indice;
    const medio = ladosMedidos(terreno.contorno)[agarre.indice]?.medio;
    const base = nace && medio ? agregarVertice(terreno.contorno, agarre.indice, medio) : terreno.contorno;
    const origen = base[indice];
    if (!origen) return null;
    const vecinos = base.filter((_, i) => i !== indice).map((p) => cajaDe([p]));
    let guias: Tramo[] = [];
    return {
      mover({ corrido, libre, metrosPorPixel }) {
        const p = { x: origen.x + corrido.x, z: origen.z + corrido.z };
        const cuadricula = libre ? 0 : sesion.getState().iman;
        const iman = pegar({
          caja: cajaDe([p]), centro: p, vecinos, cuadricula,
          tolerancia: cuadricula > 0 ? PIXELES_IMAN * metrosPorPixel : 0,
        });
        const nuevo = moverVertice(base, indice, { x: p.x + iman.dx, z: p.z + iman.dz });
        // Donde la forma se cruzaría, la esquina se queda en el último lugar que servía
        if (contornoValido(nuevo)) {
          contorno = nuevo;
          elegido = indice;
          guias = cuadricula > 0 ? iman.guias : [];
        }
        return { contorno, guias };
      },
      guardar,
    };
  }

  function soltar() {
    const habia = actual;
    actual = null;
    vivo = { guias: [] };
    return habia;
  }

  return {
    vivo: () => vivo,
    empezar(agarre: Agarre) {
      const [id] = sesion.getState().seleccion;
      const montado = id === undefined ? undefined : objetos.buscar(id);
      const seccion = id === undefined ? undefined : objetos.buscarSeccion(id);
      actual = seccion ? ajustarSeccion(seccion, agarre, { objetos, almacen, sesion, pasoDe }) : montado ? dePieza(montado, agarre) : deTerreno(agarre);
    },
    mover(paso: Paso) {
      if (!actual) return;
      vivo = actual.mover(paso);
      alMover();
    },
    guardar: () => { soltar()?.guardar(); },
    cancelar: () => { soltar(); },
  };
}

export type Ajustador = ReturnType<typeof crearAjustador>;
