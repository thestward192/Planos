/** 1 = noche cerrada, 0 = pleno día. Amanece de 5 a 7 y anochece de 17 a 19. */
export function cuantoDeNoche(hora: number): number {
  const luz = Math.min((hora - 5) / 2, (19 - hora) / 2);
  return 1 - Math.max(0, Math.min(1, luz));
}
