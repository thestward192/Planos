import { Toast } from 'radix-ui';
import { useStore } from 'zustand';
import { textos } from '../../textos/es';
import { avisoActual, cerrarAviso } from './avisoActual';

/** Pastilla arriba de la pantalla. Se pone una vez y se usa con `mostrarAviso`. F8 lleva el foco. */
export function Avisos() {
  const aviso = useStore(avisoActual, (s) => s.aviso);
  return (
    <Toast.Provider label={textos.base.avisos} swipeDirection="up">
      {aviso && (
        <Toast.Root
          key={aviso.id}
          duration={aviso.alDeshacer ? 8000 : 4000}
          onOpenChange={(abierto) => { if (!abierto) cerrarAviso(aviso.id); }}
          className="aparece material flex min-h-11 items-center rounded-full pl-5 data-[swipe=move]:translate-y-(--radix-toast-swipe-move-y)"
        >
          <Toast.Title className="py-2 pr-5">{aviso.texto}</Toast.Title>
          {aviso.alDeshacer && (
            <Toast.Action
              altText={textos.base.deshacer}
              onClick={aviso.alDeshacer}
              className="presionable min-h-11 rounded-full px-5 font-semibold -outline-offset-2"
            >
              {textos.base.deshacer}
            </Toast.Action>
          )}
        </Toast.Root>
      )}
      <Toast.Viewport className="fixed top-16 left-1/2 z-50 w-max max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-full" />
    </Toast.Provider>
  );
}
