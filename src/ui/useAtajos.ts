import { useEffect } from 'react';
import type { AlmacenVivo } from '../estado/almacen';

/** Ctrl/⌘ Z deshace; con Shift, o Ctrl Y, rehace. Los demás atajos llegan en la tarea 1.2. */
export function useAtajos(almacen: AlmacenVivo) {
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      // Mientras se escribe, el navegador deshace el texto
      if (e.target instanceof HTMLElement && e.target.matches('input, textarea')) return;
      const tecla = e.key.toLowerCase();
      const { deshacer, rehacer } = almacen.getState();
      if (tecla === 'z') (e.shiftKey ? rehacer : deshacer)();
      else if (tecla === 'y') rehacer();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', alTeclear);
    return () => { window.removeEventListener('keydown', alTeclear); };
  }, [almacen]);
}
