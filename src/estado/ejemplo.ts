import { piezaDeCatalogo } from '../catalogo/indice';
import { documentoNuevo } from '../dominio/documentoNuevo';
import { textos } from '../textos/es';
import { crearAlmacen } from './almacen';

/** Escenario y tres mesas, como en las capturas aprobadas. Es el ejemplo que se abre desde la lista de proyectos. */
export function almacenDeEjemplo() {
  const almacen = crearAlmacen(documentoNuevo({ nombre: textos.ejemplo.nombre }));
  const { agregarPieza, abrir } = almacen.getState();
  agregarPieza(piezaDeCatalogo('escenario.dj', { nombre: textos.ejemplo.escenario, z: -8 }));
  [2.5, -1.5, -5.5].forEach((x, i) => {
    agregarPieza(piezaDeCatalogo('mesa.redonda', { nombre: textos.ejemplo.mesa(i + 1), x, z: 4.5 }));
  });
  abrir(almacen.getState().documento);
  return almacen;
}
