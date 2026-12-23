import { Group, InstancedMesh, Matrix4 } from 'three';
import type { Huella } from '../../dominio/huella';
import type { Pieza } from '../../dominio/tipos';
import { type Asiento, type DefPieza, type Grupo, medida, opcion } from '../contrato';
import { MUESTRAS_TELA } from '../kit/colores';
import { V } from '../kit/geometria';
import type { Kit } from '../kit/kit';
import { geoCopa } from './centroDeMesa';
import { tarimaDeMesa } from './piso';

/** Lo que todas las mesas comparten: opciones, telas y tarima propia. */

const TELAS_MESA = ['coral', 'esmeralda', 'hueso', 'noche'] as const;
const TELAS_MANTEL = ['hueso', 'noche', 'coral', 'esmeralda'] as const;

export const ALTO_TARIMA: DefPieza['medidas'] = {
  altoTarima: { base: 0.2, min: 0.2, max: 0.6, paso: 0.05, unidad: 'm' },
};
export const opcionesDeMesa = (cambios: Record<string, boolean> = {}): Record<string, boolean> =>
  ({ cordon: false, alfombra: false, tarima: false, mantel: false, centro: true, numero: true, ...cambios });

/** Tela de las sillas y, si la mesa puede llevarlo, del mantel. */
export const vestidoDeMesa = (conMantel = true): Pick<DefPieza, 'estilos' | 'muestras' | 'soloCon'> => ({
  estilos: { tela: TELAS_MESA, ...(conMantel && { telaMantel: TELAS_MANTEL }) },
  muestras: { tela: MUESTRAS_TELA, telaMantel: MUESTRAS_TELA },
  soloCon: { altoTarima: 'tarima', ...(conMantel && { telaMantel: 'mantel' }) },
});

/** Altura de la tarima propia, o 0 si no tiene. */
export const pisoDeMesa = (p: Pieza, opciones: DefPieza['opciones']) =>
  (opcion(p, opciones, 'tarima') ? medida(p, ALTO_TARIMA, 'altoTarima') : 0);

/** Pone el conjunto sobre su tarima, si la tiene. */
export function sobreSuTarima(kit: Kit, grupo: Grupo, huella: Huella, alto: number): Grupo {
  if (alto <= 0) return grupo;
  const raiz = new Group();
  grupo.raiz.position.y = alto;
  raiz.add(tarimaDeMesa(kit, huella, alto), grupo.raiz);
  return { ...grupo, raiz, ...(grupo.vela && { vela: grupo.vela.clone().add(V(0, alto, 0)) }) };
}

/** Una copa por puesto, `adentro` metros hacia el centro desde la silla. */
export function copas(kit: Kit, puestos: Asiento[], adentro: number, alto: number) {
  const todas = new InstancedMesh(geoCopa(kit), kit.mat.vidrio, puestos.length);
  const m = new Matrix4();
  puestos.forEach(({ x, z, giro }, i) => {
    const a = (giro * Math.PI) / 180;
    const [nx, nz] = [Math.sin(a), Math.cos(a)];
    todas.setMatrixAt(i, m.makeTranslation(x - nx * adentro + nz * 0.11, alto, z - nz * adentro - nx * 0.11));
  });
  return todas;
}
