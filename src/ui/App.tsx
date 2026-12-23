import { lazy, Suspense } from 'react';
import { textos } from '../textos/es';
import { Avisos } from './base/Avisos';
import { Proyectos } from './Proyectos';
import { useProyectoAbierto } from './ruta';

/** El editor trae el catálogo y Three.js: se carga aparte para que la página aparezca primero. */
const Proyecto = lazy(() => import('./Proyecto'));

/** Muestra de componentes en /componentes. Solo en desarrollo: no viaja en la app publicada. */
const Componentes = import.meta.env.DEV ? lazy(() => import('./Componentes')) : null;
const esMuestra = window.location.pathname === '/componentes';

export function App() {
  const proyecto = useProyectoAbierto();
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
        {Componentes && esMuestra ? <Componentes />
          : proyecto !== null ? <Proyecto key={proyecto} id={proyecto} /> : <Proyectos />}
      </Suspense>
      {/* Aquí y no en cada pantalla: un aviso sigue a la vista al pasar de una a otra */}
      {!esMuestra && <Avisos />}
    </>
  );
}
