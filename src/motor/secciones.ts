import { BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, ShapeGeometry } from 'three';
import { malla, unir } from '../catalogo/kit/geometria';
import type { Kit } from '../catalogo/kit/kit';
import { bordeDeSeccion } from '../catalogo/partes/bordes';
import { contornoDeSeccion, puntosDeForma } from '../dominio/forma';
import { ladosDe, type Lugar } from '../dominio/geometria';
import type { Punto, Sector } from '../dominio/tipos';

export interface SeccionMontada {
  sector: Sector;
  raiz: Group;
  lugar: Lugar;
  /** En el terreno. */
  contorno: Punto[];
}

const aRadianes = (grados: number) => (grados * Math.PI) / 180;
/** Cuánto se ve el color del piso: fuerte en el plano, suave en 3D. */
const TINTE = { plano: 0.42, tres: 0.2 };

const mismoDibujo = (a: Sector, b: Sector) =>
  a.contorno === b.contorno && a.color === b.color && a.elevacion === b.elevacion && a.borde === b.borde;

function figura(puntos: Punto[]) {
  const s = new Shape();
  // Shape vive en XY; con Y = -Z, el giro lo deja mirando hacia arriba
  puntos.forEach((p, i) => (i === 0 ? s.moveTo(p.x, -p.z) : s.lineTo(p.x, -p.z)));
  return s;
}

/** Línea fina de color en la orilla. */
const orilla = (puntos: Punto[]) => unir(ladosDe(puntos).map(([a, b]) => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return new BoxGeometry(Math.hypot(dx, dz) + 0.05, 0.012, 0.07)
    .rotateY(-Math.atan2(dz, dx)).translate((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
}));

/** Piso teñido, tarima, orilla y cintas o vallas de cada sección. */
export function crearSecciones(raiz: Group, kit: Kit) {
  let montadas = new Map<string, SeccionMontada>();
  const pisos = new Set<MeshStandardMaterial>();

  function construir({ contorno, color, elevacion = 0, borde }: Sector): Group {
    const g = new Group();
    const puntos = puntosDeForma(contorno);
    const piso = kit.material(`seccion:piso:${color}`, () => new MeshStandardMaterial({
      color, roughness: 0.9, transparent: true, opacity: TINTE.tres, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }));
    pisos.add(piso);
    const linea = kit.material(`seccion:orilla:${color}`, () => new MeshStandardMaterial({ color, roughness: 0.7 }));
    if (elevacion > 0) {
      const bloque = new ExtrudeGeometry(figura(puntos), { depth: elevacion, bevelEnabled: false }).rotateX(-Math.PI / 2);
      g.add(malla(bloque, kit.mat.tarima));
    }
    const tinte = new Mesh(new ShapeGeometry(figura(puntos)).rotateX(-Math.PI / 2), piso);
    tinte.position.y = elevacion + 0.02;
    tinte.receiveShadow = true;
    const filo = malla(orilla(puntos), linea, 0, elevacion + 0.02, 0);
    filo.castShadow = false;
    g.add(tinte, filo);
    if (borde) {
      const cerco = bordeDeSeccion(kit, contorno, borde, color);
      cerco.position.y = elevacion;
      g.add(cerco);
    }
    raiz.add(g);
    return g;
  }

  function quitar({ raiz: g }: SeccionMontada) {
    raiz.remove(g);
    kit.liberarPieza(g);
  }

  function montar(sector: Sector, lugar: Lugar, previa: SeccionMontada | undefined): SeccionMontada {
    const sirve = previa && mismoDibujo(previa.sector, sector);
    if (previa && !sirve) quitar(previa);
    const g = sirve ? previa.raiz : construir(sector);
    g.position.set(lugar.x, 0, lugar.z);
    g.rotation.y = aRadianes(lugar.giro);
    g.visible = !sector.oculto;
    return { sector, raiz: g, lugar, contorno: contornoDeSeccion(sector.contorno, lugar) };
  }

  return {
    /** En el orden del documento, sin las ocultas. */
    lista: () => [...montadas.values()].filter((s) => !s.sector.oculto),
    buscar: (id: string) => montadas.get(id),
    sincronizar(sectores: { sector: Sector; lugar: Lugar }[]) {
      const nuevas = new Map(sectores.map(({ sector, lugar }) => [sector.id, montar(sector, lugar, montadas.get(sector.id))]));
      for (const [id, previa] of montadas) if (!nuevas.has(id)) quitar(previa);
      montadas = nuevas;
    },
    /** Cambia lo que se ve sin tocar el documento. */
    poner(sector: Sector, lugar: Lugar) {
      montadas.set(sector.id, montar(sector, lugar, montadas.get(sector.id)));
    },
    /** `plano` va de 0 (3D) a 1. */
    actualizar(plano: number) {
      for (const m of pisos) m.opacity = TINTE.tres + (TINTE.plano - TINTE.tres) * plano;
    },
    liberar() {
      montadas.forEach(quitar);
      montadas.clear();
    },
  };
}
