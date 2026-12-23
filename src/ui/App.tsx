import { lazy, Suspense } from 'react';
import { textos } from '../textos/es';

/** El editor trae el catálogo y Three.js: se carga aparte para que la página aparezca primero. */
const Editor = lazy(() => import('./Editor'));

export function App() {
  return (
    <>
      <h1 className="sr-only">{textos.nombreApp}</h1>
      <Suspense
        fallback={
          <p role="status" className="grid min-h-dvh place-items-center p-4 text-center">
            {textos.escena.cargando}
          </p>
        }
      >
        <Editor />
      </Suspense>
    </>
  );
}
