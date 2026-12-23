import { createStore } from 'zustand';

export interface Aviso {
  id: number;
  texto: string;
  /** Muestra el botón Deshacer. */
  alDeshacer?: () => void;
}

/** Aviso a la vista. Uno solo: el nuevo reemplaza al anterior. */
export const avisoActual = createStore<{ aviso: Aviso | null }>(() => ({ aviso: null }));

let siguiente = 1;

export function mostrarAviso(texto: string, alDeshacer?: () => void): void {
  avisoActual.setState({ aviso: { id: siguiente++, texto, alDeshacer } });
}

/** Con `id` solo cierra ese aviso, por si ya salió otro. */
export function cerrarAviso(id: number): void {
  if (avisoActual.getState().aviso?.id === id) avisoActual.setState({ aviso: null });
}
