import { Group } from 'three';
import { contornoRedondeado } from '../../dominio/camino';
import type { Pieza } from '../../dominio/tipos';
import { type Asiento, definirPieza, type DefPieza, medida, opcion } from '../contrato';
import { malla, V } from '../kit/geometria';
import { centroDeMesa } from '../partes/centroDeMesa';
import { cordonVip, ESPACIO_CORDON } from '../partes/cordon';
import { GRUESO_MANTEL, mantel } from '../partes/mantel';
import { geoPie, sobreDeMesa } from '../partes/mesaRecta';
import { alfombra } from '../partes/piso';
import { ALTO_TARIMA, copas, opcionesDeMesa, pisoDeMesa, sobreSuTarima, vestidoDeMesa } from '../partes/vestir';

const medidas: DefPieza['medidas'] = {
  diametro: { base: 0.7, min: 0.6, max: 1, paso: 0.05, unidad: 'm' },
  alto: { base: 1.1, min: 0.95, max: 1.2, paso: 0.05, unidad: 'm' },
  ...ALTO_TARIMA,
};
const opciones = opcionesDeMesa();
const BANCOS = 4;
const A_BANCO = 0.2;

const radioDe = (p: Pieza) => medida(p, medidas, 'diametro') / 2;
/** Mesa y bancos, con la persona sentada. */
const espacioDe = (p: Pieza) => radioDe(p) + ((p.asientos?.cantidad ?? 0) > 0 ? 0.55 : 0.1);
const huella: DefPieza['huella'] = (p) =>
  ({ forma: { t: 'circulo', radio: espacioDe(p) + (opcion(p, opciones, 'cordon') ? ESPACIO_CORDON : 0) } });

function asientos(p: Pieza): Asiento[] {
  const n = Math.min(p.asientos?.cantidad ?? 0, BANCOS);
  const r = radioDe(p) + A_BANCO;
  const altura = pisoDeMesa(p, opciones) + (opcion(p, opciones, 'alfombra') ? 0.012 : 0);
  return Array.from({ length: n }, (_, i) => {
    const vuelta = (i + 0.5) / n;
    const a = vuelta * Math.PI * 2;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, giro: vuelta * 360, altura };
  });
}

export default definirPieza({
  tipo: 'mesa.coctelera', familia: 'mesas', nombre: 'Mesa coctelera', medidas, opciones, ...vestidoDeMesa(),
  asientoBase: { tipo: 'asiento.banco', cantidad: BANCOS, disposicion: 'repartidas' },
  huella,
  choque: (p) => ({ forma: { t: 'circulo', radio: espacioDe(p) } }),
  asientos,

  construir(p, kit) {
    const R = radioDe(p);
    const H = medida(p, medidas, 'alto');
    const con = (clave: string) => opcion(p, opciones, clave);
    const borde = contornoRedondeado(R * 2, R * 2, R);
    const clave = `o${String(R)}`;
    const raiz = new Group();
    raiz.add(
      sobreDeMesa(kit, clave, borde, H),
      malla(kit.geo(`coctelera:pie:${clave}:${String(H)}`, () => geoPie(R * 0.62, H)), kit.mat.laton),
    );
    const conMantel = con('mantel');
    if (conMantel) raiz.add(mantel(kit, clave, borde, H, 0.3, p.estilo.telaMantel ?? 'hueso'));
    const encima = H + (conMantel ? GRUESO_MANTEL : 0);
    const centro = centroDeMesa(kit, { medioAncho: R, centro: con('centro'), balde: false, numero: con('numero'), codigo: p.codigo });
    centro.position.y = encima;
    raiz.add(copas(kit, asientos(p), A_BANCO + 0.1, encima), centro);
    if (con('alfombra')) raiz.add(alfombra(kit, { forma: { t: 'circulo', radio: espacioDe(p) } }));
    if (con('cordon')) raiz.add(cordonVip(kit, espacioDe(p) + 0.17));
    return sobreSuTarima(kit, { raiz, vela: V(0, H + 0.8, 0) }, huella(p), pisoDeMesa(p, opciones));
  },
});
