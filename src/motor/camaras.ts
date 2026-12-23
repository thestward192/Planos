import { MathUtils, MOUSE, type PerspectiveCamera, Spherical, TOUCH, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { calcularPose, type Encuadre, esEditable, type Pose, type Vista } from './poses';

const mezcla = MathUtils.lerp;
const suave = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const DURACION = 1.5;

interface Transicion {
  avance: number;
  dura: number;
  desde: Pose;
  hasta: Pose;
  corrimiento: [number, number];
  plano: number;
}

/** Las cuatro vistas y el paso continuo entre ellas. */
export function crearCamaras(camara: PerspectiveCamera, lienzo: HTMLElement, encuadre: () => Encuadre, quieto: boolean) {
  const orbita = new OrbitControls(camara, lienzo);
  orbita.enableDamping = true;
  orbita.dampingFactor = 0.08;
  let vista: Vista = 'tres';
  let transicion: Transicion | null = null;
  let corrimiento: [number, number] = [0, 0];
  let plano = 0;
  let editableAntes = true;
  /** Hacia dónde mira la persona al caminar o sentarse, en radianes. */
  const mirada = { giro: 0, sube: 0 };

  function corrimientoFinal(): [number, number] {
    if (!esEditable(vista)) return [0, 0];
    const { izquierda, derecha, abajo } = encuadre().margenes;
    return [derecha - izquierda, abajo];
  }

  function terminar({ hasta }: Transicion) {
    transicion = null;
    if (!esEditable(vista)) {
      const v = hasta.mira.clone().sub(hasta.posicion).normalize();
      mirada.giro = Math.atan2(-v.x, -v.z);
      mirada.sube = Math.asin(v.y);
      return;
    }
    const tres = vista === 'tres';
    const distancia = hasta.posicion.distanceTo(hasta.mira);
    orbita.target.copy(hasta.mira);
    orbita.enabled = true;
    orbita.enableRotate = tres;
    orbita.mouseButtons.LEFT = tres ? MOUSE.ROTATE : MOUSE.PAN;
    orbita.mouseButtons.MIDDLE = tres ? MOUSE.DOLLY : MOUSE.PAN;
    orbita.touches.ONE = tres ? TOUCH.ROTATE : TOUCH.PAN;
    orbita.maxDistance = tres ? Math.max(60, distancia * 1.5) : distancia * 1.2;
    orbita.minDistance = tres ? 2.5 : distancia * 0.2;
    orbita.maxPolarAngle = tres ? 1.53 : Math.PI;
    orbita.zoomToCursor = !tres;
    orbita.update();
  }

  /** Interpola el encuadre (distancia × tangente del lente), no la distancia sola. */
  function avanzar(tr: Transicion, dt: number) {
    tr.avance = Math.min(1, tr.avance + dt / tr.dura);
    const e = suave(tr.avance);
    const { desde, hasta } = tr;
    const mitad = (grados: number) => Math.tan((grados * Math.PI) / 360);
    camara.fov = mezcla(desde.lente, hasta.lente, e);
    const v0 = desde.posicion.clone().sub(desde.mira);
    const v1 = hasta.posicion.clone().sub(hasta.mira);
    const radio =
      mezcla(v0.length() * mitad(desde.lente), v1.length() * mitad(hasta.lente), e) / mitad(camara.fov);
    const s0 = new Spherical().setFromVector3(v0);
    const s1 = new Spherical().setFromVector3(v1);
    const giro = Math.atan2(Math.sin(s1.theta - s0.theta), Math.cos(s1.theta - s0.theta));
    const mira = desde.mira.clone().lerp(hasta.mira, e);
    camara.position
      .setFromSphericalCoords(radio, mezcla(s0.phi, s1.phi, e), s0.theta + giro * e)
      .add(mira);
    camara.lookAt(mira);
    orbita.target.copy(mira);
    const [fx, fy] = corrimientoFinal();
    corrimiento = [mezcla(tr.corrimiento[0], fx, e), mezcla(tr.corrimiento[1], fy, e)];
    plano = mezcla(tr.plano, vista === 'plano' ? 1 : 0, e);
    if (tr.avance >= 1) terminar(tr);
  }

  return {
    mirada,
    vista: () => vista,
    /** 0 en 3D, 1 en plano; intermedio durante el cambio. */
    plano: () => plano,
    enTransicion: () => transicion !== null,

    irA(nueva: Vista, deUnaVez = false) {
      vista = nueva;
      orbita.enabled = false;
      let miraActual = orbita.target.clone();
      if (!editableAntes) {
        miraActual = camara.position.clone().addScaledVector(camara.getWorldDirection(new Vector3()), 12);
      }
      editableAntes = esEditable(nueva);
      transicion = {
        avance: 0,
        dura: deUnaVez || quieto ? 0.001 : DURACION,
        desde: { posicion: camara.position.clone(), mira: miraActual, lente: camara.fov },
        hasta: calcularPose(nueva, encuadre()),
        corrimiento: [...corrimiento],
        plano,
      };
    },

    actualizar(dt: number) {
      if (transicion) avanzar(transicion, dt);
      else if (esEditable(vista)) orbita.update();
      else camara.rotation.set(mirada.sube, mirada.giro, 0, 'YXZ');

      const { ancho, alto } = encuadre();
      // Sin ajustar `near`, el plano parpadea por falta de precisión
      camara.near = esEditable(vista)
        ? Math.max(0.1, camara.position.distanceTo(orbita.target) * 0.06)
        : 0.08;
      if (plano > 0.5) camara.near = camara.position.y * 0.6;
      camara.setViewOffset(ancho, alto, corrimiento[0] / 2, corrimiento[1] / 2, ancho, alto);
    },
    liberar: () => { orbita.dispose(); },
  };
}

export type Camaras = ReturnType<typeof crearCamaras>;
