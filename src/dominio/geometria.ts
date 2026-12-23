import type { Punto } from './tipos';

interface Lugar extends Punto {
  giro: number;
}

/** Deja un giro en grados entre -180 (sin incluir) y 180. */
export function normalizarGiro(grados: number): number {
  const resto = ((grados % 360) + 360) % 360;
  return resto > 180 ? resto - 360 : resto;
}

/** Pasa un lugar relativo al padre al espacio del padre. Mismo sentido de giro que `rotation.y` en three. */
export function salirDePadre(hijo: Lugar, padre: Lugar): Lugar {
  const rad = (padre.giro * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sen = Math.sin(rad);
  return {
    x: padre.x + hijo.x * cos + hijo.z * sen,
    z: padre.z - hijo.x * sen + hijo.z * cos,
    giro: normalizarGiro(hijo.giro + padre.giro),
  };
}
