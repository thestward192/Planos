import { current, isDraft, produce } from 'immer';
import { CATALOGO } from '../catalogo/indice';
import { ocupadosDe, piezaDeMuestra } from '../catalogo/ocupados';
import { llenar } from '../dominio/calculos/llenado';
import { nuevoId, seriePieza, tomarCodigo } from '../dominio/codigos';
import type { FormaCorrida } from '../dominio/forma';
import { entrarA, lugarEnTerreno, normalizarGiro } from '../dominio/geometria';
import { redondear } from '../dominio/numeros';
import type { Documento, Pieza, Sector } from '../dominio/tipos';
import { textos } from '../textos/es';
import { cambiarForma } from './acciones';

export type ContenidoMesas = Extract<NonNullable<Sector['contenido']>, { t: 'mesas' }>;

/** Lo más que pone el llenado en una sección, para que la app siga fluida. */
export const TOPE_MESAS = 300;

const esMesa = (tipo: string) => CATALOGO.get(tipo)?.familia === 'mesas';

/** Las mesas de una sección. `automaticas` son las que el llenado puede mover o quitar. */
export function mesasDe(doc: Documento, id: string): { automaticas: Pieza[]; fijas: Pieza[] } {
  const mesas = doc.orden.flatMap((o) => {
    const pieza = doc.objetos[o];
    return pieza?.clase === 'pieza' && pieza.padre === id && esMesa(pieza.tipo) ? [pieza] : [];
  });
  const libre = (m: Pieza) => !m.fijada && !m.bloqueado && !m.oculto;
  return { automaticas: mesas.filter(libre), fijas: mesas.filter((m) => !libre(m)) };
}

/** Cómo es cada mesa del llenado. */
export const mesaModelo = ({ mesa, plantilla }: ContenidoMesas): Pieza => ({ ...piezaDeMuestra(mesa), ...plantilla });

const numeroDe = (codigo: string) => Number(/\d+$/.exec(codigo)?.[0] ?? 0);
const iguales = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Vuelve a acomodar las mesas automáticas de una sección. Las que ya están conservan su id y su código;
 * se crean las que faltan y se quitan las que sobran. Lo fijado no se toca. Modifica el borrador recibido.
 */
export function rellenar(doc: Documento, id: string, idNuevo: (indice: number) => string = nuevoId) {
  const plano = isDraft(doc) ? current(doc) : doc;
  const sector = plano.objetos[id];
  if (sector?.clase !== 'sector' || sector.contenido?.t !== 'mesas' || !sector.contenido.automatico) return;
  const { contenido } = sector;
  const def = CATALOGO.get(contenido.mesa);
  if (!def) return;

  const modelo = mesaModelo(contenido);
  const { automaticas, fijas } = mesasDe(plano, id);
  const propias = new Set(automaticas.map((m) => m.id));
  const base = lugarEnTerreno(plano.objetos, id);
  const ocupados = ocupadosDe(plano).filter((o) => !propias.has(o.id)).map(({ id: cual, huella, lugar }) => ({
    id: cual, huella, lugar: { ...entrarA(lugar, base), giro: normalizarGiro(lugar.giro - base.giro) },
  }));
  const escenario = ocupados.find((o) => {
    const pieza = plano.objetos[o.id];
    return pieza?.clase === 'pieza' && CATALOGO.get(pieza.tipo)?.familia === 'escenarios';
  })?.lugar ?? null;
  const { patron, separacion, margen, cantidad, orientar = false } = contenido;
  const pedidas = Math.min(TOPE_MESAS, cantidad === 'maxima' ? TOPE_MESAS : cantidad) - fijas.length;
  const { lugares } = llenar({
    forma: sector.contorno, huella: def.huella(modelo), patron, separacion, margen, ocupados, escenario, orientar, cantidad: pedidas,
  });

  const { tipo, medidas, estilo, opciones, asientos } = modelo;
  const enOrden = automaticas.toSorted((a, b) => numeroDe(a.codigo) - numeroDe(b.codigo));
  const usados = new Set(Object.values(plano.objetos).map((o) => o.codigo));
  const serie = seriePieza(tipo, sector.codigo);
  lugares.forEach((lugar, i) => {
    const datos = {
      tipo, medidas, estilo, opciones, ...(asientos && { asientos }),
      x: redondear(lugar.x, 4), z: redondear(lugar.z, 4), giro: redondear(lugar.giro, 2),
    };
    const previa = enOrden[i];
    if (!previa) {
      const codigo = tomarCodigo(doc, serie, 'numeros', usados);
      const nueva: Pieza = {
        ...datos, id: idNuevo(i), codigo, nombre: textos.seccion.mesa(numeroDe(codigo)),
        clase: 'pieza', padre: id, bloqueado: false, oculto: false,
      };
      doc.objetos[nueva.id] = nueva;
      doc.orden.push(nueva.id);
      return;
    }
    // Solo lo que cambió: así ni el historial ni el 3D rehacen de más
    const cambios = Object.entries(datos).filter(([clave, valor]) => !iguales(previa[clave as keyof Pieza], valor));
    if (cambios.length > 0) Object.assign(doc.objetos[previa.id] ?? {}, Object.fromEntries(cambios));
  });

  const sobran = enOrden.slice(lugares.length);
  if (sobran.length === 0) return;
  const fuera = new Set(sobran.map((m) => m.id));
  for (const m of fuera) Reflect.deleteProperty(doc.objetos, m);
  doc.orden = doc.orden.filter((o) => !fuera.has(o));
  // Mover un deslizador pone y quita mesas muchas veces: los últimos números vuelven a estar libres.
  // Uno que borró la persona corta la cuenta y no se reutiliza.
  const codigos = new Set(sobran.map((m) => m.codigo));
  for (let n = doc.consecutivos[serie] ?? 0; n > 0 && codigos.has(`${serie}${String(n)}`); n--) doc.consecutivos[serie] = n - 1;
}

/** Después de mover algo: una sección movida se acomoda a lo que tiene cerca, y todas siguen al escenario. */
export function rellenarMovidas(doc: Documento, ids: string[]) {
  const movidos = ids.map((id) => doc.objetos[id]);
  const todas = movidos.some((o) => o?.clase === 'pieza' && CATALOGO.get(o.tipo)?.familia === 'escenarios');
  for (const id of todas ? [...doc.orden] : ids) rellenar(doc, id);
}

/** Todas las mesas de la sección vuelven a ser del llenado, menos las bloqueadas. */
export function acomodarTodas(doc: Documento, id: string) {
  for (const { id: mesa } of mesasDe(doc, id).fijas) {
    const pieza = doc.objetos[mesa];
    if (pieza?.clase === 'pieza') delete pieza.fijada;
  }
  rellenar(doc, id);
}

/** El documento como quedaría con otra forma, para verlo mientras se estira. */
export const previaDeForma = (doc: Documento, id: string, forma: FormaCorrida): Documento =>
  produce(doc, (borrador) => {
    cambiarForma(borrador, id, forma);
    rellenar(borrador, id, (i) => `previa:${String(i)}`);
  });
