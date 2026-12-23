import { type BufferGeometry, Color, type Material, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D, Mesh, InstancedMesh } from 'three';
import { TELAS } from './colores';

const std = (color: string, roughness: number, metalness = 0, extra = {}) =>
  new MeshStandardMaterial({ color, roughness, metalness, ...extra });

const crearMateriales = () => ({
  aluminio: std('#c3c8ca', 0.32, 0.95),
  negro: std('#111415', 0.55, 0.2),
  tarima: std('#2b2f30', 0.4, 0.1),
  tela: std('#0c0e0f', 0.95),
  caja: std('#17191a', 0.7, 0.1),
  rejilla: std('#3a4043', 0.5, 0.5),
  laton: std('#c59a55', 0.26, 1),
  sobre: std('#0f1112', 0.12, 0.3),
  acero: std('#b9bfc1', 0.28, 1),
  vidrio: std('#f3fbff', 0.04, 0.1, { transparent: true, opacity: 0.3, depthWrite: false }),
  botella: std('#123d25', 0.1, 0.2),
  foil: std('#d9b063', 0.3, 1),
  cordon: std('#8f1f1c', 0.8),
  figura: std('#2c3335', 0.8),
  piel: std('#8d5f45', 0.7),
  alfombra: std('#14302d', 0.98),
});

function crearTapizado(nombre: string) {
  const color = TELAS[nombre] ?? TELAS.coral;
  return new MeshPhysicalMaterial({
    color,
    roughness: 0.82,
    sheen: 1,
    sheenRoughness: 0.4,
    sheenColor: new Color(color).lerp(new Color('#fff'), 0.35),
  });
}

/**
 * Materiales y geometrías que comparten todas las piezas.
 * Lo que una pieza crea por su cuenta se libera con ella; lo del kit, solo al cerrar el motor.
 */
export function crearKit() {
  const mat = crearMateriales();
  const geometrias = new Map<string, BufferGeometry>();
  const materiales = new Map<string, Material>(Object.entries(mat));

  const compartidos = new Set<unknown>(Object.values(mat));

  const guardado = <T>(mapa: Map<string, unknown>, clave: string, crear: () => T): T => {
    const previo = mapa.get(clave) as T | undefined;
    if (previo !== undefined) return previo;
    const nuevo = crear();
    mapa.set(clave, nuevo);
    compartidos.add(nuevo);
    return nuevo;
  };

  return {
    mat,
    /** Geometría compartida. La clave incluye el tipo y las medidas que la definen. */
    geo: (clave: string, crear: () => BufferGeometry) => guardado(geometrias, clave, crear),
    material: <T extends Material>(clave: string, crear: () => T) => guardado(materiales, clave, crear),
    tapizado: (nombre: string) => guardado(materiales, `tapizado:${nombre}`, () => crearTapizado(nombre)),

    /** Si una geometría o un material es del kit, y por eso lo pueden usar varias piezas. */
    esCompartido: (cosa: BufferGeometry | Material) => compartidos.has(cosa),

    /** Libera lo que solo usa esta pieza. */
    liberarPieza(raiz: Object3D) {
      raiz.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const malla = o as Mesh<BufferGeometry, Material>;
        if (o instanceof InstancedMesh) o.dispose();
        if (!compartidos.has(malla.geometry)) malla.geometry.dispose();
        if (!compartidos.has(malla.material)) {
          if (malla.material instanceof MeshStandardMaterial) malla.material.map?.dispose();
          malla.material.dispose();
        }
      });
    },
    liberar() {
      for (const g of geometrias.values()) g.dispose();
      for (const m of materiales.values()) {
        if (m instanceof MeshStandardMaterial) m.map?.dispose();
        m.dispose();
      }
    },
  };
}

export type Kit = ReturnType<typeof crearKit>;
