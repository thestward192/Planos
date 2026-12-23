import { Group } from 'three';
import { contornoRedondeado } from '../../dominio/camino';
import type { Huella } from '../../dominio/huella';
import type { Pieza } from '../../dominio/tipos';
import { ASIENTO_INTEGRADO, type Asiento, type DefMedida, definirPieza, medida, opcion } from '../contrato';
import { malla, V } from '../kit/geometria';
import { centroDeMesa } from './centroDeMesa';
import { cordonRecto, ESPACIO_CORDON } from './cordon';
import { geoPie, sobreDeMesa } from './mesaRecta';
import { alfombra } from './piso';
import { puestosDeSofa, type Sofa, sofaEnU } from './sofa';
import { ALTO_TARIMA, copas, opcionesDeMesa, pisoDeMesa, sobreSuTarima, vestidoDeMesa } from './vestir';

/** Mesa que va dentro del sofá, con su centro respecto al conjunto. */
interface MesaInterior {
  ancho: number;
  fondo: number;
  z: number;
  /** Radio de las esquinas. */
  radio: number;
}

interface ConSofa {
  tipo: string;
  nombre: string;
  /** Del conjunto completo, por fuera del sofá. */
  ancho: DefMedida;
  fondo: DefMedida;
  alto: DefMedida;
  puestos: number;
  opciones: Record<string, boolean>;
  sofa: (ancho: number, fondo: number) => Sofa;
  mesa: (sofa: Sofa) => MesaInterior;
}

/** Conjuntos con sofá en U propio: lounge y reservado. Abren hacia -Z, donde suele estar el escenario. */
export function mesaConSofa(c: ConSofa) {
  const medidas = { ancho: c.ancho, fondo: c.fondo, alto: c.alto, ...ALTO_TARIMA };
  const opciones = opcionesDeMesa(c.opciones);
  delete opciones.mantel;
  const sofaDe = (p: Pieza) => c.sofa(medida(p, medidas, 'ancho'), medida(p, medidas, 'fondo'));
  const espacio = (p: Pieza, extra: number): Huella => {
    const { ancho, fondo } = sofaDe(p);
    return { forma: { t: 'rect', ancho: ancho + 2 * extra, fondo: fondo + 2 * extra } };
  };
  const huella = (p: Pieza) => espacio(p, 0.05 + (opcion(p, opciones, 'cordon') ? ESPACIO_CORDON : 0));
  const asientos = (p: Pieza): Asiento[] => puestosDeSofa(sofaDe(p), p.asientos?.cantidad ?? 0, pisoDeMesa(p, opciones));

  return definirPieza({
    tipo: c.tipo, familia: 'mesas', nombre: c.nombre, medidas, opciones, ...vestidoDeMesa(false),
    asientoBase: { tipo: ASIENTO_INTEGRADO, cantidad: c.puestos, disposicion: 'sofa' },
    huella,
    choque: (p) => espacio(p, 0.05),
    asientos,

    construir(p, kit) {
      const sofa = sofaDe(p);
      const mesa = c.mesa(sofa);
      const H = medida(p, medidas, 'alto');
      const con = (clave: string) => opcion(p, opciones, clave);
      const clave = `${String(mesa.ancho)}x${String(mesa.fondo)}r${String(mesa.radio)}`;
      const sobre = new Group();
      sobre.position.z = mesa.z;
      const centro = centroDeMesa(kit, {
        medioAncho: mesa.ancho / 2, medioFondo: mesa.fondo / 2, balde: mesa.ancho >= 0.55,
        centro: con('centro'), numero: con('numero'), codigo: p.codigo,
      });
      centro.position.y = H;
      sobre.add(
        sobreDeMesa(kit, clave, contornoRedondeado(mesa.ancho, mesa.fondo, mesa.radio), H),
        malla(kit.geo(`pie:${clave}:${String(H)}`, () => geoPie(Math.min(mesa.ancho, mesa.fondo) * 0.34, H)), kit.mat.laton),
        centro,
      );
      const raiz = new Group();
      raiz.add(sofaEnU(kit, sofa, p.estilo.tela ?? 'coral'), sobre, copasSobre());
      if (con('alfombra')) raiz.add(alfombra(kit, espacio(p, 0.05)));
      if (con('cordon')) raiz.add(cordonRecto(kit, sofa.ancho + 0.1, sofa.fondo + 0.1, 'adelante'));
      return sobreSuTarima(kit, { raiz, vela: V(0, H + 1.15, mesa.z) }, huella(p), pisoDeMesa(p, opciones));

      /** El sofá rodea la mesa: cada copa va en la orilla más cercana a su puesto. */
      function copasSobre() {
        const [w, d] = [mesa.ancho / 2 - 0.1, mesa.fondo / 2 - 0.1];
        const enMesa = asientos(p).map((s) => {
          const [x, z] = [s.x, s.z - mesa.z];
          const k = mesa.radio >= mesa.ancho / 2 ? w / Math.hypot(x, z) : Math.min(1, w / Math.abs(x || 1e-6), d / Math.abs(z || 1e-6));
          return { ...s, x: x * k, z: z * k + mesa.z };
        });
        return copas(kit, enMesa, 0, H);
      }
    },
  });
}
