import type { z } from 'zod';
import type {
  esquemaBorde,
  esquemaCampos,
  esquemaForma,
  esquemaObjeto,
  esquemaPieza,
  esquemaPunto,
  esquemaReglas,
  esquemaSector,
} from './esquemas';

/** Metros. X = derecha, Z = hacia el público. */
export type Punto = z.infer<typeof esquemaPunto>;
export type Forma = z.infer<typeof esquemaForma>;
export type Borde = z.infer<typeof esquemaBorde>;
export type Entrada = Borde['entradas'][number];
export type Reglas = z.infer<typeof esquemaReglas>;
export type Pieza = z.infer<typeof esquemaPieza>;
export type Sector = z.infer<typeof esquemaSector>;
export type Objeto = z.infer<typeof esquemaObjeto>;
export type Documento = z.infer<typeof esquemaCampos>;
