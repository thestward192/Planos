import { useCallback, useSyncExternalStore } from 'react';

/** Desde aquí el panel va al lado; con menos ancho es una hoja inferior. Ver docs/UI_ESTILO.md. */
export const PANTALLA_ANCHA = '(min-width: 1024px)';

/** Si se cumple una condición de CSS, y se actualiza cuando cambia. */
export function useMedio(condicion: string): boolean {
  const escuchar = useCallback(
    (avisar: () => void) => {
      const medio = window.matchMedia(condicion);
      medio.addEventListener('change', avisar);
      return () => { medio.removeEventListener('change', avisar); };
    },
    [condicion],
  );
  return useSyncExternalStore(escuchar, () => window.matchMedia(condicion).matches);
}
