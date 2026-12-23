import { Color, DirectionalLight, HemisphereLight, MathUtils, PointLight, type Scene, SpotLight, type Vector3 } from 'three';
import type { Iluminacion } from '../catalogo/contrato';
import { V } from '../catalogo/kit/geometria';
import type { Caja, Lugar } from '../dominio/geometria';
import { alTerreno, type Montado } from './objetos';

const mezcla = MathUtils.lerp;
const SOL_DIA = new Color('#fff1da');
const LUNA = new Color('#8fb4d8');
const NEBLINA_DIA = new Color('#b9cbd2');
const NEBLINA_NOCHE = new Color('#2c2a2c');

export interface Momento {
  /** 0 = día, 1 = noche */
  noche: number;
  /** 0 = 3D, 1 = plano */
  plano: number;
  segundos: number;
  quieto: boolean;
}

/** Grupo fijo de luces reales. Agregar piezas no agrega luces. Tabla en docs/CALIDAD_3D.md. */
export function crearLuces(escena: Scene) {
  const hemisferio = new HemisphereLight('#9fc3d0', '#3a3428', 1);
  const sol = new DirectionalLight('#fff', 1);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.03;
  const foco = new SpotLight('#ffe4c4', 900, 30, 0.42, 0.7);
  foco.castShadow = true;
  foco.shadow.mapSize.set(1024, 1024);
  foco.shadow.bias = -0.0006;
  const barridos = [0, 1].map(() => new SpotLight('#fff', 500, 34, 0.3, 0.8));
  const brillo = new PointLight('#fff', 60, 26);
  const velas = [0, 1, 2].map(() => new PointLight('#ffb070', 0, 7));
  escena.add(hemisferio, sol, sol.target, foco, foco.target, brillo, ...velas);
  for (const b of barridos) escena.add(b, b.target);

  let escenario: { luz: Iluminacion; lugar: Lugar } | null = null;

  return {
    /** El sol y su sombra cubren todo el terreno. */
    ajustarTerreno({ minX, maxX, minZ, maxZ }: Caja) {
      const [cx, cz] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
      const r = Math.max(maxX - minX, maxZ - minZ) / 2 + 6;
      const k = r / 26;
      sol.position.set(cx - 16 * k, 24 * k, cz + 18 * k);
      sol.target.position.set(cx, 0, cz);
      Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 70 * k });
      sol.shadow.camera.updateProjectionMatrix();
    },
    /** Las luces del espectáculo siguen al primer escenario. */
    seguirEscenario(montado: Montado | undefined) {
      const luz = montado?.grupo.iluminacion;
      escenario = montado && luz ? { luz, lugar: montado.lugar } : null;
      if (!escenario || !luz) return;
      const { lugar } = escenario;
      const [a, b] = luz.colores;
      foco.position.copy(alTerreno(luz.foco.desde, lugar));
      foco.target.position.copy(alTerreno(luz.foco.hacia, lugar));
      brillo.position.copy(alTerreno(luz.brillo, lugar));
      brillo.color.set(a);
      barridos.forEach((l, k) => {
        l.color.set(k ? b : a);
        l.position.copy(alTerreno(luz.barridos[k ? 1 : 0], lugar));
      });
    },
    /** Las velas reales van a las tres mesas más cercanas a la cámara. */
    ponerVelas(mesas: Montado[], camara: Vector3) {
      const cercanas = mesas
        .flatMap(({ grupo, lugar }) => (grupo.vela ? [alTerreno(grupo.vela, lugar)] : []))
        .sort((p, q) => p.distanceToSquared(camara) - q.distanceToSquared(camara));
      velas.forEach((l, k) => {
        const p = cercanas[k];
        l.userData.encendida = p !== undefined;
        if (p) l.position.copy(p);
      });
    },
    actualizar({ noche: n, plano, segundos: t, quieto }: Momento) {
      const enEscena = escenario ? 1 - plano : 0;
      hemisferio.intensity = mezcla(mezcla(1.5, 0.55, n), 1.5, plano);
      sol.intensity = mezcla(mezcla(3.6, 0.42, n), 1.2, plano);
      sol.color.copy(SOL_DIA).lerp(LUNA, n);
      escena.environmentIntensity = mezcla(mezcla(0.5, 0.27, n), 0.6, plano);
      foco.intensity = mezcla(120, 1900, n) * enEscena;
      brillo.intensity = 70 * n * enEscena;
      velas.forEach((l, k) => {
        const llama = quieto ? 1 : 0.96 + 0.04 * Math.sin(t * 7 + k * 2);
        l.intensity = l.userData.encendida ? 3.4 * n * (1 - plano) * llama : 0;
      });
      barridos.forEach((l, k) => {
        l.intensity = 900 * n * enEscena;
        if (!escenario) return;
        const a = t * 0.3 + k * 2.4;
        const punto = V((k ? 1 : -1) * (3 + 3 * Math.sin(a)), 0, escenario.luz.frente + 7 + 3 * Math.cos(a * 0.8));
        l.target.position.copy(alTerreno(punto, escenario.lugar));
      });
    },
    colorDeNeblina: (destino: Color, n: number) => destino.copy(NEBLINA_DIA).lerp(NEBLINA_NOCHE, n),
    liberar() {
      for (const l of [sol, foco, brillo, ...barridos, ...velas]) l.dispose();
      hemisferio.dispose();
    },
  };
}
