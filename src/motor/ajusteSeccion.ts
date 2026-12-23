import { pasarBorde } from '../dominio/borde';
import { agregarVertice, contornoValido, ladosMedidos, moverVertice } from '../dominio/contorno';
import { ajustarMedida, estirarRectangulo, giroHacia } from '../dominio/estirar';
import { enTerreno, SECCION } from '../dominio/forma';
import { cajaDe, entrarA, type Lugar } from '../dominio/geometria';
import { pegar } from '../dominio/imanes';
import type { Forma, Punto } from '../dominio/tipos';
import type { AlmacenVivo } from '../estado/almacen';
import { previaDeForma } from '../estado/llenado';
import type { SesionViva } from '../estado/sesion';
import type { Agarre } from './agarres';
import { type Ajuste, GIRO, type Paso } from './ajuste';
import { PIXELES_IMAN } from './arrastre';
import type { Objetos } from './objetos';
import type { SeccionMontada } from './secciones';

interface Entrada {
  objetos: Objetos;
  almacen: AlmacenVivo;
  sesion: SesionViva;
  pasoDe: (paso: number, libre: boolean) => number;
}

/** Estirar, girar y cambiar la forma de una sección. Lo que tiene adentro solo la sigue al girar. */
export function ajustarSeccion(
  { sector, lugar }: SeccionMontada, agarre: Agarre, { objetos, almacen, sesion, pasoDe }: Entrada,
): Ajuste {
  const inicio: Lugar = { ...lugar };
  const vieja = sector.contorno;
  let forma = vieja;
  let donde = inicio;
  let elegido: number | null = null;
  const seLlena = sector.contenido?.t === 'mesas' && sector.contenido.automatico === true;

  /** La forma con el puntero donde está, o null si así no se puede. */
  function nuevaForma({ punto, corrido, libre, proporcion, metrosPorPixel }: Paso) {
    const p = entrarA(punto, inicio);
    const antes = entrarA({ x: punto.x - corrido.x, z: punto.z - corrido.z }, inicio);
    const limite = (l: { min: number; max: number; paso: number }) => ({ ...l, paso: pasoDe(l.paso, libre) });
    const crece = Math.hypot(p.x, p.z) - Math.hypot(antes.x, antes.z);
    const solo = (f: Forma) => ({ forma: f, lugar: inicio, guias: [] });

    if (vieja.t === 'rect' && agarre.t === 'lado') {
      const l = limite(SECCION.lado);
      const r = estirarRectangulo({ ancho: vieja.ancho, fondo: vieja.fondo, lugar: inicio }, agarre.lado, corrido, { ancho: l, fondo: l }, proporcion);
      return { forma: { t: vieja.t, ancho: r.ancho, fondo: r.fondo }, lugar: r.lugar, guias: [] };
    }
    if (vieja.t === 'circulo') return solo({ t: 'circulo', radio: ajustarMedida(vieja.radio + crece, limite(SECCION.radio)) });
    if (vieja.t === 'arco') {
      const { radioInt, radioExt, desde, hasta } = vieja;
      if (agarre.t === 'radio') {
        return solo({ ...vieja, radioExt: ajustarMedida(radioExt + crece, { ...limite(SECCION.radio), min: radioInt + SECCION.grueso }) });
      }
      if (agarre.t === 'radioInt') {
        return solo({ ...vieja, radioInt: ajustarMedida(radioInt + crece, { ...limite(SECCION.radioInterior), max: radioExt - SECCION.grueso }) });
      }
      if (agarre.t === 'angulo') {
        const base = vieja[agarre.cual];
        const grados = (Math.atan2(p.x, p.z) * 180) / Math.PI;
        // Al pasar por detrás, el ángulo salta de 180 a -180: se usa el equivalente más cercano
        const cerca = grados + 360 * Math.round((base - grados) / 360);
        const l = limite(SECCION.angulo);
        const topes = agarre.cual === 'desde' ? { max: hasta - SECCION.apertura } : { min: desde + SECCION.apertura };
        return solo({ ...vieja, [agarre.cual]: ajustarMedida(cerca, { ...l, ...topes }) });
      }
    }
    if (vieja.t === 'libre' && (agarre.t === 'vertice' || agarre.t === 'medio')) {
      const nace = agarre.t === 'medio';
      const indice = nace ? agarre.indice + 1 : agarre.indice;
      const medio = ladosMedidos(vieja.puntos)[agarre.indice]?.medio;
      const base = nace && medio ? agregarVertice(vieja.puntos, agarre.indice, medio) : vieja.puntos;
      const enPiso = enTerreno(base, inicio);
      const origen = enPiso[indice];
      if (!origen) return null;
      const q: Punto = { x: origen.x + corrido.x, z: origen.z + corrido.z };
      const cuadricula = libre ? 0 : sesion.getState().iman;
      const iman = pegar({
        caja: cajaDe([q]), centro: q, cuadricula,
        vecinos: enPiso.filter((_, i) => i !== indice).map((v) => cajaDe([v])),
        tolerancia: cuadricula > 0 ? PIXELES_IMAN * metrosPorPixel : 0,
      });
      const puntos = moverVertice(base, indice, entrarA({ x: q.x + iman.dx, z: q.z + iman.dz }, inicio));
      // Donde la forma se cruzaría, la esquina se queda en el último lugar que servía
      if (!contornoValido(puntos, SECCION.lado)) return null;
      elegido = indice;
      return { forma: { t: vieja.t, puntos }, lugar: inicio, guias: cuadricula > 0 ? iman.guias : [] };
    }
    return null;
  }

  const corridoDe = (nuevo: Lugar) => entrarA(nuevo, inicio);
  let guias: ReturnType<typeof pegar>['guias'] = [];

  return {
    mover(paso) {
      if (agarre.t === 'giro') {
        donde = { ...inicio, giro: giroHacia(inicio, paso.punto, pasoDe(GIRO, paso.libre) === 0 ? 1 : GIRO) };
        objetos.ponerLugares([{ id: sector.id, lugar: donde }]);
        return { guias: [], girando: true };
      }
      const r = nuevaForma(paso);
      if (r) {
        guias = r.guias;
        // Rehacer el dibujo cuesta: solo si la forma cambió de verdad
        if (JSON.stringify(r.forma) !== JSON.stringify(forma)) {
          forma = r.forma;
          donde = r.lugar;
          if (seLlena) {
            // Las mesas se reacomodan mientras se estira; al soltar o cancelar vuelve a mandar el documento
            objetos.sincronizar(previaDeForma(almacen.getState().documento, sector.id, { forma, corrido: corridoDe(donde) }));
            return { guias };
          }
          const borde = sector.borde && pasarBorde(sector.borde, vieja, forma, corridoDe(donde));
          objetos.ponerSeccion({ ...sector, contorno: forma, ...(borde && { borde }) }, donde);
        }
      }
      return { guias };
    },
    guardar() {
      const { cambiarForma, mover } = almacen.getState();
      if (agarre.t === 'giro') mover([{ id: sector.id, giro: sector.giro + donde.giro - inicio.giro }]);
      else if (JSON.stringify(forma) !== JSON.stringify(vieja)) cambiarForma(sector.id, { forma, corrido: corridoDe(donde) });
      if (elegido !== null) sesion.getState().ponerVertice(elegido);
    },
  };
}
