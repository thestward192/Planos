import { ACESFilmicToneMapping, Box3, DirectionalLight, HemisphereLight, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Sphere, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearKit } from '../catalogo/kit/kit';
import { V } from '../catalogo/kit/geometria';
import { piezaDeMuestra } from '../catalogo/ocupados';
import type { Pieza } from '../dominio/tipos';
import { crearObjetos } from './objetos';

export interface Foto {
  ancho: number;
  alto: number;
  /** Cada pieza y dónde va, en metros. */
  piezas: { tipo: string; x?: number; z?: number; datos?: Partial<Pieza> }[];
  /** Desde dónde se mira, respecto al centro. */
  desde?: [number, number, number];
}

/** Deja la figura al centro, tan grande como quepa. */
function recortar(lienzo: HTMLCanvasElement, ancho: number, alto: number): string {
  const { width: w, height: h } = lienzo;
  const copia = document.createElement('canvas');
  Object.assign(copia, { width: w, height: h });
  const leer = copia.getContext('2d', { willReadFrequently: true });
  leer?.drawImage(lienzo, 0, 0);
  const datos = leer?.getImageData(0, 0, w, h).data ?? [];
  let [x0, x1, y0, y1] = [w, 0, h, 0];
  for (let i = 3; i < datos.length; i += 4) {
    if ((datos[i] ?? 0) < 8) continue;
    const [x, y] = [((i - 3) / 4) % w, Math.floor((i - 3) / 4 / w)];
    [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  }
  const escala = 0.96 * Math.min(ancho / (x1 - x0 + 1), alto / (y1 - y0 + 1));
  const final = document.createElement('canvas');
  Object.assign(final, { width: ancho, height: alto });
  const ctx = final.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingQuality = 'high';
    const [dw, dh] = [(x1 - x0) * escala, (y1 - y0) * escala];
    ctx.drawImage(lienzo, x0, y0, x1 - x0, y1 - y0, (ancho - dw) / 2, (alto - dh) / 2, dw, dh);
  }
  return final.toDataURL('image/webp', 0.86);
}

/** Imagen de una o varias piezas con fondo transparente. La usan `npm run miniaturas` y las capturas del catálogo. */
export function fotografiar({ ancho, alto, piezas, desde = [0.55, 0.62, -0.8] }: Foto): string {
  const lienzo = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, preserveDrawingBuffer: true });
  // Se dibuja más grande y después se recorta lo vacío
  const lado = Math.max(ancho, alto) * 3;
  renderer.setSize(lado, lado, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const escena = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const reflejos = pmrem.fromScene(new RoomEnvironment(), 0.04);
  escena.environment = reflejos.texture;
  escena.environmentIntensity = 0.7;
  const kit = crearKit();
  const cuerpo = new Box3();
  const montadas = piezas.map(({ tipo, x = 0, z = 0, datos }) => {
    const objetos = crearObjetos(kit);
    const muestra = objetos.ponerMuestra({ ...piezaDeMuestra(tipo), codigo: 'M8', ...datos });
    muestra?.grupo.verHaces?.(false);
    muestra?.grupo.animar?.(6, 1);
    objetos.raiz.position.set(x, 0, z);
    objetos.actualizar(0, V(0, 0, 0));
    escena.add(objetos.raiz);
    cuerpo.union(new Box3().setFromObject(objetos.raiz));
    return objetos;
  });

  const bola = cuerpo.getBoundingSphere(new Sphere());
  const r = bola.radius;
  const sol = new DirectionalLight('#fff1da', 3);
  sol.position.copy(bola.center).add(V(-r * 1.2, r * 2, -r * 1.4));
  sol.target.position.copy(bola.center);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 5 });
  escena.add(sol, sol.target, new HemisphereLight('#cfe0e6', '#4a4338', 1.4));

  const camara = new PerspectiveCamera(24, 1, r * 3, r * 10);
  const hacia = new Vector3(...desde).normalize();
  camara.position.copy(bola.center).addScaledVector(hacia, r * 6);
  camara.lookAt(bola.center);
  camara.updateMatrixWorld();
  // Se acerca hasta que la caja llena la imagen
  const esquinas = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
    V(i & 1 ? cuerpo.max.x : cuerpo.min.x, i & 2 ? cuerpo.max.y : cuerpo.min.y, i & 4 ? cuerpo.max.z : cuerpo.min.z));
  const usa = Math.max(...esquinas.map((e) => {
    const p = e.project(camara);
    return Math.max(Math.abs(p.x), Math.abs(p.y));
  }));
  camara.zoom = 0.94 / usa;
  camara.updateProjectionMatrix();
  renderer.render(escena, camara);
  const imagen = recortar(lienzo, ancho, alto);

  for (const objetos of montadas) objetos.liberar();
  kit.liberar();
  reflejos.dispose();
  pmrem.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return imagen;
}
