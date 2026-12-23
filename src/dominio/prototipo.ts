import { z } from 'zod';
import { nuevoId } from './codigos';
import { contornoRectangular, documentoNuevo } from './documentoNuevo';
import type { Documento, Pieza } from './tipos';

/** Versión 1: el JSON que da el botón Datos del prototipo aprobado. */

const comun = {
  id: z.string().min(1),
  posicion: z.object({ x: z.number(), z: z.number() }),
  giro: z.number(),
};

const esquemaV1 = z.object({
  version: z.literal(1),
  terreno: z.object({ ancho: z.number().positive(), fondo: z.number().positive() }),
  ambiente: z.enum(['noche', 'dia']),
  objetos: z.array(
    z.discriminatedUnion('pieza', [
      z.object({
        ...comun,
        pieza: z.literal('escenario-dj'),
        medidas: z.object({
          ancho: z.number(),
          fondo: z.number(),
          alto: z.number(),
          torre: z.number(),
          luces: z.string(),
        }),
      }),
      z.object({
        ...comun,
        pieza: z.literal('mesa-vip-redonda'),
        medidas: z.object({
          diametro: z.number(),
          alto: z.number(),
          sillas: z.int().nonnegative(),
          tela: z.string(),
          cordon: z.boolean(),
        }),
      }),
    ]),
  ),
});

type ObjetoV1 = z.infer<typeof esquemaV1>['objetos'][number];

/** El prototipo nunca dibujaba más sillas de las que caben; se guarda lo que se veía. */
const sillasQueCaben = (diametro: number) =>
  Math.floor((2 * Math.PI * (diametro / 2 + 0.3)) / 0.68);

function convertirObjeto(viejo: ObjetoV1): Pieza {
  const base = {
    id: nuevoId(),
    codigo: viejo.id,
    padre: null,
    ...viejo.posicion,
    giro: viejo.giro,
    bloqueado: false,
    oculto: false,
    clase: 'pieza' as const,
  };
  if (viejo.pieza === 'escenario-dj') {
    const { luces, ...medidas } = viejo.medidas;
    return {
      ...base,
      nombre: 'Escenario',
      tipo: 'escenario.dj',
      medidas,
      estilo: { luces },
      opciones: {},
    };
  }
  const { diametro, alto, sillas, tela, cordon } = viejo.medidas;
  return {
    ...base,
    nombre: `Mesa ${/\d+$/.exec(viejo.id)?.[0] ?? ''}`.trim(),
    tipo: 'mesa.redonda',
    medidas: { diametro, alto },
    estilo: { tela },
    opciones: { cordon },
    asientos: {
      tipo: 'asiento.sillon',
      cantidad: Math.min(sillas, sillasQueCaben(diametro)),
      disposicion: 'repartidas',
    },
  };
}

/** Lanza ZodError si los datos no son un diseño del prototipo. */
export function migrarV1(datos: unknown): Documento {
  const v1 = esquemaV1.parse(datos);
  const doc = documentoNuevo({
    nombre: 'Diseño importado',
    terreno: {
      contorno: contornoRectangular(v1.terreno.ancho, v1.terreno.fondo),
      piso: 'lastre',
    },
    ambiente: { hora: v1.ambiente === 'noche' ? 21 : 12, entorno: 'montanas' },
  });
  for (const viejo of v1.objetos) {
    const pieza = convertirObjeto(viejo);
    doc.objetos[pieza.id] = pieza;
    doc.orden.push(pieza.id);

    const [, serie, numero] = /^(.*?)(\d+)$/.exec(pieza.codigo) ?? [];
    if (serie !== undefined) {
      doc.consecutivos[serie] = Math.max(doc.consecutivos[serie] ?? 0, Number(numero));
    }
    // Sus mesas se llaman VIP-A/M1 sin que exista el sector: la letra A queda tomada.
    if (pieza.codigo.startsWith('VIP-A/')) doc.consecutivos['VIP-'] = 1;
  }
  return doc;
}
