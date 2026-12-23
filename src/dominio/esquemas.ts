import { z } from 'zod';
import { buscarProblemas } from './coherencia';

/** Forma de los datos guardados. Los tipos de `tipos.ts` salen de aquí. Ver docs/MODELO_DATOS.md. */

const metros = z.number();
const positivo = z.number().positive();
const noNegativo = z.number().nonnegative();
const entero = z.int().nonnegative();
const id = z.string().min(1);

export const esquemaPunto = z.object({ x: metros, z: metros });

export const esquemaForma = z.discriminatedUnion('t', [
  z.object({ t: z.literal('rect'), ancho: positivo, fondo: positivo }),
  z.object({ t: z.literal('circulo'), radio: positivo }),
  z.object({
    t: z.literal('arco'),
    radioInt: noNegativo,
    radioExt: positivo,
    desde: z.number(),
    hasta: z.number(),
  }),
  z.object({ t: z.literal('libre'), puntos: z.array(esquemaPunto).min(3) }),
]);

export const esquemaReglas = z.object({
  personasPorM2: z.number().min(0.5).max(4),
  espacioSilla: positivo,
  fondoSilla: noNegativo,
  pasilloMesas: noNegativo,
  pasilloPrincipal: noNegativo,
  distanciaEscenario: noNegativo,
});

const base = {
  id,
  codigo: z.string().min(1),
  nombre: z.string(),
  padre: id.nullable(),
  x: metros,
  z: metros,
  giro: z.number(),
  bloqueado: z.boolean(),
  oculto: z.boolean(),
};

const esquemaAsientos = z.object({ tipo: z.string(), cantidad: entero, disposicion: z.string() });

export const esquemaPieza = z.object({
  ...base,
  clase: z.literal('pieza'),
  tipo: z.string().min(1),
  medidas: z.record(z.string(), z.number()),
  estilo: z.record(z.string(), z.string()),
  opciones: z.record(z.string(), z.boolean()),
  asientos: esquemaAsientos.optional(),
  fijada: z.boolean().optional(),
});

const contenidoMesas = z.object({
  t: z.literal('mesas'),
  mesa: z.string().min(1),
  patron: z.enum(['cuadricula', 'intercalado', 'curva']),
  separacion: noNegativo,
  margen: noNegativo,
  cantidad: z.union([z.literal('maxima'), entero]),
  /** La app pone y acomoda las mesas. Sin esto, la sección solo tiene las que se pongan a mano. */
  automatico: z.boolean().optional(),
  /** Cada mesa mira al escenario. */
  orientar: z.boolean().optional(),
  /** Cómo son las mesas del llenado. Si falta, como salen del catálogo. */
  plantilla: z.object({
    medidas: z.record(z.string(), z.number()),
    estilo: z.record(z.string(), z.string()),
    opciones: z.record(z.string(), z.boolean()),
    asientos: esquemaAsientos.optional(),
  }).optional(),
});

const contenidoButacas = z.object({
  t: z.literal('butacas'),
  asiento: z.string().min(1),
  filas: entero,
  porFila: z.union([entero, z.array(entero)]),
  anchoAsiento: positivo,
  fondoFila: positivo,
  elevacionFila: noNegativo,
  curva: z.number(),
  pasillos: z.array(z.object({ despuesDe: entero, ancho: positivo })),
  numeracion: z.object({
    filas: z.enum(['letras', 'numeros']),
    desde: z.enum(['izquierda', 'derecha', 'centro']),
  }),
  excepciones: z.record(
    z.string(),
    z.object({ quitado: z.literal(true).optional(), tipo: z.string().optional() }),
  ),
});

const contenidoPie = z.object({ t: z.literal('pie') });

/** Lo que rodea físicamente a una sección, con sus entradas. */
export const esquemaBorde = z.object({
  tipo: z.enum(['cinta', 'cordon', 'valla', 'baranda']),
  /** Índices de los lados que lo llevan, en el orden de `ladosDeForma`. */
  lados: z.union([z.literal('todos'), z.array(entero)]),
  /** `en`: metros desde el inicio del lado. */
  entradas: z.array(z.object({ lado: entero, en: noNegativo, ancho: positivo })),
});

export const esquemaSector = z.object({
  ...base,
  clase: z.literal('sector'),
  contorno: esquemaForma,
  color: z.string(),
  contenido: z.discriminatedUnion('t', [contenidoMesas, contenidoButacas, contenidoPie]).nullable(),
  precio: z.object({ por: z.enum(['mesa', 'puesto', 'persona']), monto: noNegativo }).optional(),
  borde: esquemaBorde.optional(),
  /** Altura del piso en metros: balcón o tarima. */
  elevacion: noNegativo.optional(),
});

export const esquemaObjeto = z.discriminatedUnion('clase', [esquemaPieza, esquemaSector]);

/** Cada campo por separado: el almacén revisa solo los que cambiaron. */
export const esquemaCampos = z.object({
  version: z.literal(2),
  id,
  nombre: z.string(),
  tipoLugar: z.enum(['lote', 'discoteca', 'salon', 'teatro', 'cine', 'estadio', 'blanco']),
  terreno: z.object({
    contorno: z.array(esquemaPunto).min(3),
    piso: z.string(),
    fondo: z
      .object({
        archivoId: id,
        metrosPorPixel: positivo,
        x: metros,
        z: metros,
        giro: z.number(),
        opacidad: z.number().min(0).max(1),
      })
      .optional(),
  }),
  ambiente: z.object({ hora: z.number().min(0).max(24), entorno: z.string() }),
  objetos: z.record(id, esquemaObjeto),
  orden: z.array(id),
  consecutivos: z.record(z.string(), entero),
  camaras: z.array(
    z.object({
      id,
      nombre: z.string(),
      pos: z.array(z.number()).length(3),
      mira: z.array(z.number()).length(3),
      fov: z.number().positive().max(179),
    }),
  ),
  reglas: esquemaReglas,
  /** De los precios. Si falta, colones. */
  moneda: z.enum(['CRC', 'USD']).optional(),
});

/** Documento completo, con las relaciones entre objetos revisadas. */
export const esquemaDocumento = esquemaCampos.superRefine((doc, ctx) => {
  for (const problema of buscarProblemas(doc)) {
    ctx.addIssue({ code: 'custom', path: problema.ruta, message: problema.mensaje });
  }
});
