import type { Caja } from './geometria';
import type { Punto } from './tipos';

export type Alineacion = 'izquierda' | 'centro' | 'derecha' | 'arriba' | 'medio' | 'abajo';

/** Caja que envuelve a todas. */
export const unirCajas = (cajas: Caja[]): Caja => ({
  minX: Math.min(...cajas.map((c) => c.minX)),
  maxX: Math.max(...cajas.map((c) => c.maxX)),
  minZ: Math.min(...cajas.map((c) => c.minZ)),
  maxZ: Math.max(...cajas.map((c) => c.maxZ)),
});

/** Cuánto correr cada caja para alinearlas. "Arriba" es el fondo del terreno, como se ve en el plano. */
export function alinear(cajas: Caja[], modo: Alineacion): Punto[] {
  const t = unirCajas(cajas);
  return cajas.map((c) => {
    switch (modo) {
      case 'izquierda': return { x: t.minX - c.minX, z: 0 };
      case 'derecha': return { x: t.maxX - c.maxX, z: 0 };
      case 'centro': return { x: (t.minX + t.maxX - c.minX - c.maxX) / 2, z: 0 };
      case 'arriba': return { x: 0, z: t.minZ - c.minZ };
      case 'abajo': return { x: 0, z: t.maxZ - c.maxZ };
      case 'medio': return { x: 0, z: (t.minZ + t.maxZ - c.minZ - c.maxZ) / 2 };
    }
  });
}

/** Deja el mismo espacio entre todas. Las de los extremos no se mueven. */
export function distribuir(cajas: Caja[], eje: 'x' | 'z'): Punto[] {
  const [min, max] = eje === 'x' ? (['minX', 'maxX'] as const) : (['minZ', 'maxZ'] as const);
  const orden = cajas.map((caja, i) => ({ caja, i })).sort((a, b) => a.caja[min] + a.caja[max] - b.caja[min] - b.caja[max]);
  const [primera, ultima] = [orden[0], orden.at(-1)];
  const corrimientos = cajas.map(() => ({ x: 0, z: 0 }));
  if (!primera || !ultima || cajas.length < 3) return corrimientos;
  const ocupado = cajas.reduce((suma, c) => suma + c[max] - c[min], 0);
  const espacio = (ultima.caja[max] - primera.caja[min] - ocupado) / (cajas.length - 1);
  let avance = primera.caja[min];
  for (const { caja, i } of orden) {
    corrimientos[i] = eje === 'x' ? { x: avance - caja.minX, z: 0 } : { x: 0, z: avance - caja.minZ };
    avance += caja[max] - caja[min] + espacio;
  }
  return corrimientos;
}
