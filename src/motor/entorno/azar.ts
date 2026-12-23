/** Números repetibles: el entorno sale siempre igual. */
export function crearAzar(semilla: number) {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export type Azar = ReturnType<typeof crearAzar>;
