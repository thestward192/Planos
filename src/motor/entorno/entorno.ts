import { Group } from 'three';
import type { Kit } from '../../catalogo/kit/kit';
import { cajaDe } from '../../dominio/geometria';
import type { Punto } from '../../dominio/tipos';
import { crearAzar } from './azar';
import { crearGuirnaldas } from './guirnaldas';
import { crearSuelo } from './suelo';
import { crearPalmeras } from './vegetacion';

/** Todo lo que rodea al evento. Se rehace solo si cambia el terreno. */
export function crearEntorno(contorno: Punto[], kit: Kit) {
  const az = crearAzar(11);
  const caja = cajaDe(contorno);
  const suelo = crearSuelo(contorno, az, kit);
  const guirnaldas = crearGuirnaldas(caja);
  const grupo = new Group();
  grupo.add(suelo.grupo, crearPalmeras(caja, az), guirnaldas.grupo);
  return {
    grupo,
    caja,
    /** `plano` va de 0 (3D) a 1 (visto desde arriba). */
    actualizar(noche: number, plano: number) {
      guirnaldas.ponerNoche(noche);
      suelo.cuadricula.lineas.visible = plano > 0.05;
      suelo.cuadricula.material.opacity = 0.16 * plano;
    },
    liberar() {
      suelo.cuadricula.lineas.geometry.dispose();
      suelo.cuadricula.material.dispose();
      kit.liberarPieza(grupo);
    },
  };
}

export type Entorno = ReturnType<typeof crearEntorno>;
