export type Tema = 'oscuro' | 'claro';

const CLAVE = 'tema';

/** Tema elegido en este equipo. Oscuro si nunca se cambió. */
export function temaGuardado(): Tema {
  try {
    return localStorage.getItem(CLAVE) === 'claro' ? 'claro' : 'oscuro';
  } catch {
    return 'oscuro'; // El navegador puede tener bloqueado el guardado.
  }
}

export function aplicarTema(tema: Tema): void {
  document.documentElement.dataset.tema = tema;
}

export function cambiarTema(tema: Tema): void {
  aplicarTema(tema);
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // Sin guardado, el tema dura hasta cerrar la página.
  }
}
