import { CanvasTexture, Color, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { malla, torno, V } from '../kit/geometria';
import type { Kit } from '../kit/kit';

export const geoCopa = (kit: Kit) =>
  kit.geo('copa', () =>
    torno([[0, 0], [0.032, 0], [0.03, 0.004], [0.005, 0.008], [0.004, 0.08], [0.018, 0.1], [0.027, 0.15], [0.024, 0.21]], 20),
  );

/** Balde con hielo y dos botellas. */
function balde(kit: Kit) {
  const { mat } = kit;
  const g = new Group();
  const botella = kit.geo('botella', () =>
    torno([[0, 0], [0.042, 0], [0.045, 0.02], [0.045, 0.17], [0.034, 0.215], [0.016, 0.25], [0.014, 0.31], [0, 0.31]]),
  );
  const foil = kit.geo('botella:foil', () =>
    torno([[0.017, 0.235], [0.016, 0.3], [0.018, 0.31], [0.014, 0.322], [0, 0.322]]),
  );
  g.add(malla(kit.geo('balde', () =>
    torno([[0, 0], [0.1, 0], [0.105, 0.01], [0.13, 0.2], [0.142, 0.205], [0.142, 0.215], [0.125, 0.213], [0.12, 0.2], [0.1, 0.03]]),
  ), mat.acero));
  for (const [x, z, giro] of [[-0.035, 0.03, 0.2], [0.045, -0.02, -0.24]] as const) {
    const b = new Group();
    b.add(malla(botella, mat.botella), malla(foil, mat.foil));
    b.position.set(x, 0.05, z);
    b.rotation.z = giro;
    g.add(b);
  }
  const cubo = kit.geo('hielo', () => new RoundedBoxGeometry(0.035, 0.035, 0.035, 1, 0.006));
  const hielo = new InstancedMesh(cubo, mat.vidrio, 22);
  const m = new Matrix4();
  const q = new Quaternion();
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const r = 0.1 * Math.sqrt(i / 22);
    q.setFromEuler(new Euler(i, i * 2, i * 3));
    m.compose(V(Math.cos(a) * r, 0.19 + (i % 3) * 0.01, Math.sin(a) * r), q, V(1, 1, 1));
    hielo.setMatrixAt(i, m);
  }
  g.add(hielo);
  return g;
}

function lamparita(kit: Kit) {
  const g = new Group();
  const llama = new Mesh(
    kit.geo('llama', () => new SphereGeometry(0.016, 12, 12).scale(1, 2.1, 1)),
    kit.material('llama', () => new MeshBasicMaterial({ color: new Color('#ffb45e').multiplyScalar(4) })),
  );
  llama.position.y = 0.075;
  g.add(
    malla(kit.geo('vela:base', () => new CylinderGeometry(0.05, 0.055, 0.015, 24)), kit.mat.laton, 0, 0.008, 0),
    malla(kit.geo('vela:vidrio', () => new CylinderGeometry(0.045, 0.045, 0.13, 24, 1, true)), kit.mat.vidrio, 0, 0.075, 0),
    llama,
  );
  return g;
}

/** Tarjeta con el sector y el número: 'VIP-A/M5' muestra VIP-A y 5. */
function texturaLetrero(codigo: string) {
  const lienzo = document.createElement('canvas');
  lienzo.width = 256;
  lienzo.height = 160;
  const x = lienzo.getContext('2d');
  if (x) {
    x.fillStyle = '#f5f3ee';
    x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#10201e';
    x.textAlign = 'center';
    x.font = '600 30px sans-serif';
    x.fillText(codigo.includes('/') ? codigo.slice(0, codigo.lastIndexOf('/')) : '', 128, 48);
    x.font = '700 78px sans-serif';
    x.fillText(/\d+$/.exec(codigo)?.[0] ?? '', 128, 126);
  }
  const t = new CanvasTexture(lienzo);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

interface Centro {
  /** De la mesa, desde el centro: a lo ancho y a lo largo. En una redonda, el radio. */
  medioAncho: number;
  medioFondo?: number;
  /** Balde y vela. Sin sitio para el balde, solo la vela. */
  centro: boolean;
  balde?: boolean;
  /** Letrero con el código. */
  numero: boolean;
  codigo: string;
}

/** Todo lo que va sobre la mesa salvo las copas. El origen es el centro del sobre. */
export function centroDeMesa(kit: Kit, { medioAncho, medioFondo = medioAncho, centro, balde: conBalde = true, numero, codigo }: Centro) {
  const k = Math.min(1, medioAncho / 0.75);
  const kz = Math.min(1, medioFondo / 0.75);
  const g = new Group();
  // En una mesa larga se repite, para que le quede cerca a todos
  const grupos = centro ? Math.max(1, Math.round(medioAncho / 0.9)) : 0;
  for (let i = 0; i < grupos; i++) {
    const x = (i - (grupos - 1) / 2) * ((medioAncho * 2) / grupos);
    const vela = lamparita(kit);
    if (conBalde) {
      const b = balde(kit);
      b.position.x = x - 0.13 * k;
      vela.position.set(x + 0.2 * k, 0, 0.08 * Math.min(1, kz * 1.5));
      g.add(b);
    } else vela.position.x = x;
    g.add(vela);
  }
  if (!numero) return g;
  const material = new MeshStandardMaterial({ map: texturaLetrero(codigo), roughness: 0.8 });
  for (const s of [0, Math.PI]) {
    const cara = new Mesh(kit.geo('letrero', () => new PlaneGeometry(0.15, 0.094)), material);
    cara.position.set(0.12 * k + Math.sin(s) * 0.01, 0.055, -0.2 * kz + Math.cos(s) * 0.012);
    cara.rotation.set(s ? 0.22 : -0.22, s, 0, 'YXZ');
    cara.castShadow = true;
    g.add(cara);
  }
  return g;
}
