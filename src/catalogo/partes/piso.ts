import { Group, Mesh } from 'three';
import { contornoRedondeado } from '../../dominio/camino';
import type { Huella } from '../../dominio/huella';
import { barrer, perfilCircular, perfilRedondeado, placa } from '../kit/barrido';
import { malla } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Borde de una huella, achicado `menos` metros. Un rectángulo queda con esquinas redondeadas. */
function bordeDe({ forma }: Huella, menos = 0, radio = 0.25) {
  if (forma.t === 'circulo') {
    const r = forma.radio - menos;
    return { clave: `o${String(r)}`, camino: contornoRedondeado(r * 2, r * 2, r) };
  }
  const [w, d] = [forma.ancho - 2 * menos, forma.fondo - 2 * menos];
  return { clave: `${String(w)}x${String(d)}`, camino: contornoRedondeado(w, d, Math.max(0.02, radio - menos)) };
}

/** Alfombra con filo de latón. */
export function alfombra(kit: Kit, huella: Huella) {
  const g = new Group();
  const { clave, camino } = bordeDe(huella);
  const tela = malla(kit.geo(`alfombra:${clave}`, () => placa(camino, 0.001, 0.012)), kit.mat.alfombra);
  tela.castShadow = false;
  const filo = new Mesh(
    kit.geo(`alfombra:filo:${clave}`, () => barrer(perfilRedondeado(-0.015, 0.015, 0.012, 0.016, 0.001, 1), bordeDe(huella, 0.07).camino, true)),
    kit.mat.laton,
  );
  g.add(tela, filo);
  return g;
}

/** Tarima baja que levanta una mesa con sus sillas. */
export function tarimaDeMesa(kit: Kit, huella: Huella, alto: number) {
  const g = new Group();
  const { clave, camino } = bordeDe(huella);
  const dentro = bordeDe(huella, 0.05).camino;
  const id = `${clave}:${String(alto)}`;
  g.add(
    malla(kit.geo(`tarimita:piso:${id}`, () => placa(camino, alto - 0.05, 0.05)), kit.mat.tarima),
    malla(kit.geo(`tarimita:cuerpo:${id}`, () => placa(dentro, 0, alto - 0.05)), kit.mat.tela),
    malla(kit.geo(`tarimita:filo:${id}`, () => barrer(perfilCircular(0.012, alto - 0.012), camino, true)), kit.mat.laton),
  );
  return g;
}
