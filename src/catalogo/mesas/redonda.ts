import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry } from 'three';
import { radioDeSillas, sillasQueCaben } from '../../dominio/calculos/sillas';
import type { Pieza } from '../../dominio/tipos';
import { definirPieza, medida, opcion, type Asiento, type DefPieza } from '../contrato';
import { malla, torno, V } from '../kit/geometria';
import { centroDeMesa, geoCopa } from '../partes/centroDeMesa';
import { contornoRedondeado } from '../../dominio/camino';
import { cordonVip } from '../partes/cordon';
import { GRUESO_MANTEL, mantel } from '../partes/mantel';
import { ALTO_TARIMA, opcionesDeMesa, pisoDeMesa, sobreSuTarima, vestidoDeMesa } from '../partes/vestir';

const medidas: DefPieza['medidas'] = {
  diametro: { base: 1.5, min: 0.9, max: 2.4, paso: 0.1, unidad: 'm' },
  alto: { base: 0.75, min: 0.6, max: 1.1, paso: 0.05, unidad: 'm' },
  ...ALTO_TARIMA,
};
const opciones = opcionesDeMesa({ cordon: true, alfombra: true });
const radioDe = (p: Pieza) => medida(p, medidas, 'diametro') / 2;

const huella: DefPieza['huella'] = (p) => ({
  forma: { t: 'circulo', radio: radioDe(p) + 0.85 + (p.opciones.cordon ? 0.33 : 0) },
});

function asientos(p: Pieza): Asiento[] {
  const diametro = radioDe(p) * 2;
  const r = radioDeSillas(diametro);
  const altura = pisoDeMesa(p, opciones) + 0.012;
  const n = Math.min(p.asientos?.cantidad ?? 0, sillasQueCaben(diametro));
  return Array.from({ length: n }, (_, i) => {
    const vuelta = (i + 0.5) / n;
    const a = vuelta * Math.PI * 2;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, giro: vuelta * 360, altura };
  });
}

export default definirPieza({
  tipo: 'mesa.redonda',
  familia: 'mesas',
  nombre: 'Mesa redonda',
  medidas,
  opciones,
  ...vestidoDeMesa(),
  asientoBase: { tipo: 'asiento.sillon', cantidad: 6, disposicion: 'repartidas' },
  huella,
  choque: (p) => ({ forma: { t: 'circulo', radio: radioDe(p) + 0.75 } }),
  asientos,

  construir(p, kit) {
    const { mat } = kit;
    const R = radioDe(p);
    const H = medida(p, medidas, 'alto');
    const geo = (parte: string, crear: Parameters<typeof kit.geo>[1]) =>
      kit.geo(`mesa.redonda:${parte}:${String(R)}:${String(H)}`, crear);
    const con = (clave: string) => opcion(p, opciones, clave);
    const raiz = new Group();

    const alfombra = malla(geo('alfombra', () => new CylinderGeometry(R + 0.8, R + 0.8, 0.012, 72)), mat.alfombra, 0, 0.007, 0);
    alfombra.castShadow = false;
    const filo = new Mesh(geo('filo', () => new RingGeometry(R + 0.72, R + 0.75, 72).rotateX(-Math.PI / 2)), mat.laton);
    filo.position.y = 0.015;
    const luz = new Mesh(
      geo('luz', () => new TorusGeometry(R - 0.07, 0.009, 6, 80).rotateX(Math.PI / 2)),
      kit.material('mesa:luz', () => new MeshBasicMaterial({ color: new Color('#ffb070').multiplyScalar(1.5) })),
    );
    luz.position.y = H - 0.045;
    if (con('alfombra')) raiz.add(alfombra, filo);
    raiz.add(
      malla(geo('sobre', () => new CylinderGeometry(R, R, 0.035, 80)), mat.sobre, 0, H - 0.018, 0),
      malla(geo('borde', () => new TorusGeometry(R, 0.019, 10, 90).rotateX(Math.PI / 2)), mat.laton, 0, H - 0.018, 0),
      luz,
      malla(geo('pie', () =>
        torno([[0, 0], [R * 0.52, 0], [R * 0.52, 0.02], [R * 0.2, 0.05], [0.06, 0.16], [0.05, H * 0.6], [0.09, H - 0.08], [R * 0.4, H - 0.036]], 48),
      ), mat.laton, 0, 0.012, 0),
    );

    const conMantel = con('mantel');
    if (conMantel) raiz.add(mantel(kit, `o${String(R)}`, contornoRedondeado(R * 2, R * 2, R), H, 0.26, p.estilo.telaMantel ?? 'hueso'));
    const encima = H + (conMantel ? GRUESO_MANTEL : 0);

    // Una copa por puesto
    const puestos = asientos(p);
    const copas = new InstancedMesh(geoCopa(kit), mat.vidrio, puestos.length);
    const m = new Matrix4();
    puestos.forEach(({ giro }, i) => {
      const a = (giro * Math.PI) / 180 + 0.16;
      copas.setMatrixAt(i, m.makeTranslation(Math.sin(a) * (R - 0.17), encima, Math.cos(a) * (R - 0.17)));
    });
    const centro = centroDeMesa(kit, { medioAncho: R, centro: con('centro'), numero: con('numero'), codigo: p.codigo });
    centro.position.y = encima;
    raiz.add(copas, centro);

    if (p.opciones.cordon) raiz.add(cordonVip(kit, R + 1.02));
    return sobreSuTarima(kit, { raiz, vela: V(0, H + 1.15, 0) }, huella(p), pisoDeMesa(p, opciones));
  },
});
