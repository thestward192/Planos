import { lugarEnTerreno } from '../dominio/geometria';
import { contornoDeSeccion } from '../dominio/forma';
import { recordar } from '../dominio/memoria';
import { buscarProblemas, type Ocupado, type SeccionPuesta } from '../dominio/problemas';
import type { Documento, Pieza } from '../dominio/tipos';
import { CATALOGO, piezaDeCatalogo } from './indice';

/** Espacio que ocupa cada pieza visible en el terreno. */
export function ocupadosDe({ objetos, orden }: Documento): Ocupado[] {
  return orden.flatMap((id) => {
    const o = objetos[id];
    if (o?.clase !== 'pieza' || o.oculto) return [];
    const def = CATALOGO.get(o.tipo);
    return def ? [{ id, huella: def.huella(o), lugar: lugarEnTerreno(objetos, id), padre: o.padre }] : [];
  });
}

/** Secciones visibles, con su contorno en el terreno. */
export function seccionesDe({ objetos, orden }: Documento): SeccionPuesta[] {
  return orden.flatMap((id) => {
    const o = objetos[id];
    if (o?.clase !== 'sector' || o.oculto) return [];
    return [{ id, contorno: contornoDeSeccion(o.contorno, lugarEnTerreno(objetos, id)) }];
  });
}

/** Lo mal puesto de todo el documento. Se calcula una vez por cada cambio. */
export const problemasDe = recordar((doc: Documento) => buscarProblemas(doc.terreno.contorno, ocupadosDe(doc), seccionesDe(doc)));

/** Una pieza recién salida del catálogo, que todavía no está en el documento. */
export const piezaDeMuestra = (tipo: string): Pieza => ({
  ...piezaDeCatalogo(tipo),
  id: '', codigo: '', clase: 'pieza', padre: null, giro: 0, bloqueado: false, oculto: false,
});
