import { BoxGeometry, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, ShapeGeometry, SRGBColorSpace } from 'three';
import { unir, V } from '../../catalogo/kit/geometria';
import type { Kit } from '../../catalogo/kit/kit';
import { cajaDe, estaDentro, ladosDe, tramosDentro } from '../../dominio/geometria';
import type { Punto } from '../../dominio/tipos';
import { type Azar, crearAzar } from './azar';

const LADO = 512;
/** Metros que cubre una repetición de la textura de lastre. */
const METROS_POR_TEXTURA = 4;

function textura(base: [number, number, number], variacion: number, repetir: [number, number], manchas: number) {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = LADO;
  const x = lienzo.getContext('2d');
  const r = crearAzar(7);
  if (x) {
    const imagen = x.createImageData(LADO, LADO);
    for (let i = 0; i < imagen.data.length; i += 4) {
      const v = (r() + r() - 1) * variacion;
      for (let k = 0; k < 3; k++) imagen.data[i + k] = (base[k] ?? 0) + v;
      imagen.data[i + 3] = 255;
    }
    x.putImageData(imagen, 0, 0);
    for (let i = 0; i < manchas; i++) {
      const [px, py, q] = [r() * LADO, r() * LADO, 1 + r() * 2.4];
      x.fillStyle = r() > 0.5 ? 'rgba(255,250,235,.16)' : 'rgba(0,0,0,.24)';
      x.beginPath();
      x.ellipse(px, py, q, q * 0.7, r() * 3, 0, 7);
      x.fill();
    }
  }
  const t = new CanvasTexture(lienzo);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(...repetir);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Plano horizontal con la forma del terreno y la textura a escala real. */
function geoTerreno(contorno: Punto[]) {
  const { minX, maxZ } = cajaDe(contorno);
  // Shape vive en XY; con Y = -Z, el giro de abajo lo deja mirando hacia arriba.
  const forma = new Shape();
  contorno.forEach((p, i) => (i === 0 ? forma.moveTo(p.x, -p.z) : forma.lineTo(p.x, -p.z)));
  const g = new ShapeGeometry(forma).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - minX) / METROS_POR_TEXTURA, (maxZ - pos.getZ(i)) / METROS_POR_TEXTURA);
  }
  return g;
}

/** Línea clara de 10 cm en el borde. */
function geoBorde(contorno: Punto[]) {
  return unir(ladosDe(contorno).map(([a, b]) => {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    return new BoxGeometry(Math.hypot(dx, dz), 0.02, 0.1)
      .rotateY(-Math.atan2(dz, dx))
      .translate((a.x + b.x) / 2, 0.005, (a.z + b.z) / 2);
  }));
}

/** Cuadrícula de 1 m, recortada al terreno. */
function crearCuadricula(contorno: Punto[]) {
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const p: number[] = [];
  for (let x = Math.ceil(minX) + 1; x < maxX; x++) {
    for (const [a, b] of tramosDentro(contorno, 'x', x)) p.push(x, 0, a, x, 0, b);
  }
  for (let z = Math.ceil(minZ) + 1; z < maxZ; z++) {
    for (const [a, b] of tramosDentro(contorno, 'z', z)) p.push(a, 0, z, b, 0, z);
  }
  for (const [a, b] of ladosDe(contorno)) p.push(a.x, 0, a.z, b.x, 0, b.z);
  const material = new LineBasicMaterial({ color: '#fff', transparent: true, opacity: 0.2 });
  const lineas = new LineSegments(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3)),
    material,
  );
  lineas.position.y = 0.02;
  return { lineas, material };
}

/** Matas de zacate alrededor del terreno. */
function crearZacate(contorno: Punto[], az: Azar) {
  const p: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const [x, z] = [Math.cos(a) * 0.05, Math.sin(a) * 0.05];
    const [ox, oz] = [0.012 * Math.sin(a), 0.012 * Math.cos(a)];
    p.push(x - ox, 0, z + oz, x + ox, 0, z - oz, x * 2.6, 0.13 + 0.05 * (i % 3), z * 2.6);
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const cantidad = 7000;
  const matas = new InstancedMesh(
    g, new MeshStandardMaterial({ color: '#5d7a3f', roughness: 1, side: DoubleSide }), cantidad,
  );
  const m = new Matrix4();
  for (let i = 0; i < cantidad; i++) {
    let punto: Punto;
    do {
      punto = {
        x: (az() - 0.5) * (maxX - minX + 26) + (minX + maxX) / 2,
        z: (az() - 0.5) * (maxZ - minZ + 24) + (minZ + maxZ) / 2,
      };
    } while (estaDentro(contorno, punto, 0.1));
    const s = 0.8 + az() * 1.7;
    matas.setMatrixAt(i, m.makeRotationY(az() * 6).scale(V(s, s, s)).setPosition(punto.x, -0.03, punto.z));
  }
  return matas;
}

/** Los materiales del piso van en el kit: pintar sus texturas tarda y no dependen del terreno. */
export function crearSuelo(contorno: Punto[], az: Azar, kit: Kit) {
  const grupo = new Group();
  const piso = (g: BufferGeometry, m: MeshStandardMaterial, y: number) => {
    const o = new Mesh(g, m);
    o.position.y = y;
    o.receiveShadow = true;
    grupo.add(o);
  };
  piso(
    new PlaneGeometry(800, 800).rotateX(-Math.PI / 2),
    kit.material('suelo:zacate', () =>
      new MeshStandardMaterial({ map: textura([58, 74, 44], 46, [160, 160], 900), roughness: 1 })),
    -0.03,
  );
  piso(
    geoTerreno(contorno),
    kit.material('suelo:lastre', () => {
      const lastre = textura([112, 106, 96], 40, [1, 1], 2600);
      return new MeshStandardMaterial({ map: lastre, bumpMap: lastre, bumpScale: 1.5, roughness: 0.86 });
    }),
    0,
  );
  const cuadricula = crearCuadricula(contorno);
  grupo.add(
    new Mesh(geoBorde(contorno), new MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.9 })),
    cuadricula.lineas,
    crearZacate(contorno, az),
  );
  return { grupo, cuadricula };
}
