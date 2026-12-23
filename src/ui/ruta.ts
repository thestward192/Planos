import { useSyncExternalStore } from 'react';

const PREFIJO = '#/proyecto/';

/** Proyecto que pide la dirección, o null para la lista. Así recargar vuelve al mismo y Atrás sale. */
const leer = () => {
  const { hash } = window.location;
  return hash.startsWith(PREFIJO) ? decodeURIComponent(hash.slice(PREFIJO.length)) : null;
};
const escuchar = (alCambiar: () => void) => {
  window.addEventListener('hashchange', alCambiar);
  return () => { window.removeEventListener('hashchange', alCambiar); };
};

export const useProyectoAbierto = () => useSyncExternalStore(escuchar, leer);
export const irAProyecto = (id: string) => { window.location.hash = `${PREFIJO}${encodeURIComponent(id)}`; };
export const irALista = () => { window.location.hash = '#/'; };
