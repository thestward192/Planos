import { nuevoId } from './codigos';
import type { Documento, Punto, Reglas } from './tipos';

/** Guías ajustables de docs/CALCULOS.md. No representan ninguna norma. */
export const REGLAS_BASE: Readonly<Reglas> = {
  personasPorM2: 2,
  espacioSilla: 0.68,
  fondoSilla: 0.85,
  pasilloMesas: 0.6,
  pasilloPrincipal: 1.2,
  distanciaEscenario: 2,
};

/** Rectángulo centrado en el origen. */
export function contornoRectangular(ancho: number, fondo: number): Punto[] {
  const x = ancho / 2;
  const z = fondo / 2;
  return [
    { x: -x, z: -z },
    { x, z: -z },
    { x, z },
    { x: -x, z },
  ];
}

export function documentoNuevo(
  datos: { nombre: string } & Partial<Pick<Documento, 'tipoLugar' | 'terreno' | 'ambiente'>>,
): Documento {
  return {
    version: 2,
    id: nuevoId(),
    tipoLugar: 'lote',
    terreno: { contorno: contornoRectangular(40, 30), piso: 'lastre' },
    ambiente: { hora: 21, entorno: 'montanas' },
    ...datos,
    objetos: {},
    orden: [],
    consecutivos: {},
    camaras: [],
    reglas: { ...REGLAS_BASE },
  };
}
