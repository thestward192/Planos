import { Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { BORDE_A_ESPALDA, puestosEnRectangulo, repartirSillas } from '../../dominio/calculos/sillas';
import { type Camino, contornoRedondeado } from '../../dominio/camino';
import type { Huella } from '../../dominio/huella';
import type { Pieza } from '../../dominio/tipos';
import { type Asiento, type DefMedida, definirPieza, medida, opcion } from '../contrato';
import { barrer, perfilCircular, placa } from '../kit/barrido';
import { malla, torno, unir, V } from '../kit/geometria';
import type { Kit } from '../kit/kit';
import { centroDeMesa } from './centroDeMesa';
import { cordonRecto, ESPACIO_CORDON } from './cordon';
import { GRUESO_MANTEL, mantel } from './mantel';
import { alfombra } from './piso';
import { ALTO_TARIMA, copas, opcionesDeMesa, pisoDeMesa, sobreSuTarima, vestidoDeMesa } from './vestir';

const luzDeMesa = (kit: Kit) =>
  kit.material('mesa:luz', () => new MeshBasicMaterial({ color: new Color('#ffb070').multiplyScalar(1.5) }));

/** Sobre oscuro con filo de latón y luz por debajo. `clave` dice la forma. */
export function sobreDeMesa(kit: Kit, clave: string, borde: Camino, alto: number) {
  const g = new Group();
  const id = `${clave}:${String(alto)}`;
  const adentro = borde.map((p) => ({ ...p, x: p.x - p.nx * 0.07, z: p.z - p.nz * 0.07 }));
  g.add(
    malla(kit.geo(`sobre:${id}`, () => placa(borde, alto - 0.035, 0.035)), kit.mat.sobre),
    malla(kit.geo(`sobre:filo:${id}`, () => barrer(perfilCircular(0.019, alto - 0.018, 10), borde, true)), kit.mat.laton),
    new Mesh(kit.geo(`sobre:luz:${id}`, () => barrer(perfilCircular(0.009, alto - 0.045, 6), adentro, true)), luzDeMesa(kit)),
  );
  return g;
}

/** Pie de latón de una mesa: base ancha, columna y apoyo. */
export const geoPie = (radio: number, alto: number) =>
  torno([[0, 0], [radio, 0], [radio, 0.02], [radio * 0.4, 0.05], [0.055, 0.15], [0.045, alto * 0.6], [0.08, alto - 0.08], [radio * 0.8, alto - 0.036]], 40);

interface Recta {
  tipo: string;
  nombre: string;
  ancho: DefMedida;
  fondo: DefMedida;
  sillas: number;
  opciones?: Record<string, boolean>;
}

/** Mesas de cuatro lados: cuadrada, rectangular e imperial. */
export function mesaRecta({ tipo, nombre, ancho, fondo, sillas, opciones: cambios }: Recta) {
  const medidas = { ancho, fondo, alto: { base: 0.75, min: 0.6, max: 1.1, paso: 0.05, unidad: 'm' as const }, ...ALTO_TARIMA };
  const opciones = opcionesDeMesa(cambios);
  const lados = (p: Pieza) => [medida(p, medidas, 'ancho'), medida(p, medidas, 'fondo')] as const;

  function asientos(p: Pieza): Asiento[] {
    const altura = pisoDeMesa(p, opciones) + (opcion(p, opciones, 'alfombra') ? 0.012 : 0);
    return puestosEnRectangulo(...lados(p), p.asientos?.cantidad ?? 0).map((s) => ({ ...s, altura }));
  }

  /** Mesa y sillas en uso. Donde no hay sillas no se guarda su espacio. */
  function espacio(p: Pieza, extra = 0): Extract<Huella['forma'], { t: 'rect' }> {
    const [w, d] = lados(p);
    const r = repartirSillas(w, d, p.asientos?.cantidad ?? 0);
    const libre = (n: number) => 2 * ((n > 0 ? BORDE_A_ESPALDA : 0.1) + extra);
    return { t: 'rect', ancho: w + libre(r.izquierda + r.derecha), fondo: d + libre(r.atras + r.adelante) };
  }
  const huella = (p: Pieza): Huella => ({ forma: espacio(p, opcion(p, opciones, 'cordon') ? ESPACIO_CORDON : 0) });

  return definirPieza({
    tipo, familia: 'mesas', nombre, medidas, opciones, ...vestidoDeMesa(),
    asientoBase: { tipo: 'asiento.sillon', cantidad: sillas, disposicion: 'repartidas' },
    huella,
    choque: (p) => ({ forma: espacio(p) }),
    asientos,

    construir(p, kit) {
      const [w, d] = lados(p);
      const H = medida(p, medidas, 'alto');
      const con = (clave: string) => opcion(p, opciones, clave);
      const borde = contornoRedondeado(w, d, 0.06);
      const clave = `${String(w)}x${String(d)}`;
      const raiz = new Group();
      raiz.add(sobreDeMesa(kit, clave, borde, H));
      const pies = Math.max(1, Math.ceil((w - 0.5) / 1.2));
      raiz.add(malla(kit.geo(`pies:${clave}:${String(H)}`, () => unir(
        Array.from({ length: pies }, (_, i) => geoPie(Math.min(w / pies, d) * 0.3, H).translate((i - (pies - 1) / 2) * (w / pies), 0, 0)),
      )), kit.mat.laton));

      const conMantel = con('mantel');
      if (conMantel) raiz.add(mantel(kit, clave, borde, H, 0.26, p.estilo.telaMantel ?? 'hueso'));
      const encima = H + (conMantel ? GRUESO_MANTEL : 0);
      const centro = centroDeMesa(kit, { medioAncho: w / 2, medioFondo: d / 2, centro: con('centro'), numero: con('numero'), codigo: p.codigo });
      centro.position.y = encima;
      raiz.add(copas(kit, asientos(p), 0.47, encima), centro);

      if (con('alfombra')) raiz.add(alfombra(kit, { forma: espacio(p) }));
      if (con('cordon')) {
        const { ancho: a, fondo: f } = espacio(p);
        raiz.add(cordonRecto(kit, a, f, 'atras'));
      }
      return sobreSuTarima(kit, { raiz, vela: V(0, H + 1.15, 0) }, huella(p), pisoDeMesa(p, opciones));
    },
  });
}
