import { ACESFilmicToneMapping, FogExp2, HalfFloatType, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const RESOLUCION_MAXIMA = 1.75;
const RESOLUCION_MINIMA = 0.75;

/** Salida aprobada: ACES, brillo y sombras suaves. Valores en docs/CALIDAD_3D.md. */
export function crearRender(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const escena = new Scene();
  const neblina = new FogExp2('#3c4b50', 0.007);
  escena.fog = neblina;
  const camara = new PerspectiveCamera(42, 1, 0.1, 900);

  const pmrem = new PMREMGenerator(renderer);
  const sala = new RoomEnvironment();
  const reflejos = pmrem.fromScene(sala, 0.04);
  escena.environment = reflejos.texture;
  sala.dispose();
  pmrem.dispose();

  const compositor = new EffectComposer(
    renderer,
    new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }),
  );
  const brillo = new UnrealBloomPass(new Vector2(4, 4), 0.4, 0.55, 1);
  const salida = new OutputPass();
  compositor.addPass(new RenderPass(escena, camara));
  compositor.addPass(brillo);
  compositor.addPass(salida);

  let resolucion = Math.min(window.devicePixelRatio || 1, RESOLUCION_MAXIMA);
  let ancho = 1;
  let alto = 1;
  function ajustar() {
    renderer.setPixelRatio(resolucion);
    renderer.setSize(ancho, alto, false);
    compositor.setPixelRatio(resolucion);
    compositor.setSize(ancho, alto);
    brillo.resolution.set(ancho / 2, alto / 2);
    camara.aspect = ancho / alto;
  }

  return {
    renderer,
    escena,
    camara,
    neblina,
    brillo,
    dibujar: (dt: number) => { compositor.render(dt); },
    pedirSombras: () => { renderer.shadowMap.needsUpdate = true; },
    medir(nuevoAncho: number, nuevoAlto: number) {
      ancho = Math.max(1, nuevoAncho);
      alto = Math.max(1, nuevoAlto);
      ajustar();
    },
    /** Si el equipo va lento, baja la resolución en vez de trabarse. */
    bajarResolucion() {
      if (resolucion <= 0.8) return;
      resolucion = Math.max(RESOLUCION_MINIMA, resolucion * 0.8);
      ajustar();
    },
    liberar() {
      reflejos.dispose();
      brillo.dispose();
      salida.dispose();
      compositor.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Render = ReturnType<typeof crearRender>;
