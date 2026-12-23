import { type Camino, enCamino, largoDeCamino } from '../../dominio/camino';
import { barrer, placa } from '../kit/barrido';
import { malla, unir } from '../kit/geometria';
import type { Kit } from '../kit/kit';

/** Lo que sube el sobre al ponerle tela. */
export const GRUESO_MANTEL = 0.006;

/** Tela sobre la mesa que cae `caida` metros con pliegues. `clave` dice la forma de la mesa. */
export function mantel(kit: Kit, clave: string, borde: Camino, alto: number, caida: number, color: string) {
  const geometria = kit.geo(`mantel:${clave}:${String(alto)}:${String(caida)}`, () => {
    // Puntos parejos: los pliegues también van en los lados rectos
    const vuelta = [...borde, ...borde.slice(0, 1)];
    const largo = largoDeCamino(vuelta);
    const n = Math.ceil(largo / 0.03);
    const pasos = Array.from({ length: n }, (_, i) => enCamino(vuelta, (i / n) * largo));
    const pliegues = Math.round(largo / 0.3);
    const y = alto + GRUESO_MANTEL;
    const orilla = 0.022;
    const falda = barrer((i) => {
      const onda = Math.sin((i / n) * Math.PI * 2 * pliegues);
      const afuera = (k: number) => orilla + k * (0.022 + 0.017 * onda);
      const alturas = [0, 0.35, 0.7, 1].map((k) => ({ k, y: y - 0.012 - k * (caida - 0.012) }));
      return [
        [0, y], [orilla * 0.7, y - 0.003],
        ...alturas.map(({ k, y: h }): [number, number] => [afuera(k), h]),
        ...alturas.toReversed().map(({ k, y: h }): [number, number] => [afuera(k) - 0.006, h]),
        [0, y - 0.006],
      // El corte va de arriba hacia abajo por afuera: se invierte para que mire hacia afuera
      ].toReversed() as [number, number][];
    }, pasos, true).toNonIndexed();
    const sobre = placa(borde, alto, GRUESO_MANTEL);
    sobre.deleteAttribute('uv');
    return unir([falda, sobre]);
  });
  return malla(geometria, kit.tapizado(color));
}
