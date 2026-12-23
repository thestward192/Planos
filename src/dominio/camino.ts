import type { Punto } from './tipos';

/** Punto de un recorrido y hacia dónde queda su lado de afuera (largo 1). */
export interface Paso extends Punto {
  nx: number;
  nz: number;
}
export type Camino = Paso[];

const RECTO = Math.PI / 2;

/** Esquina redondeada de `desde` a `desde` + 90°. 0 mira a +Z y 90° a +X. */
function esquina(cx: number, cz: number, radio: number, desde: number): Camino {
  const n = Math.max(6, Math.ceil(radio * 24));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = desde + (i / n) * RECTO;
    const [nx, nz] = [Math.sin(a), Math.cos(a)];
    return { x: cx + nx * radio, z: cz + nz * radio, nx, nz };
  });
}

const sinRepetir = (camino: Camino) =>
  camino.filter((p, i) => {
    const antes = camino[i - 1];
    return !antes || Math.hypot(p.x - antes.x, p.z - antes.z) > 1e-6;
  });

/** Borde de un rectángulo de esquinas redondeadas; con `radio` igual a medio lado es un círculo. Empieza al centro de +Z. */
export function contornoRedondeado(ancho: number, fondo: number, radio: number): Camino {
  const r = Math.max(0.005, Math.min(radio, ancho / 2, fondo / 2));
  const [x, z] = [ancho / 2 - r, fondo / 2 - r];
  const camino = sinRepetir([
    { x: 0, z: fondo / 2, nx: 0, nz: 1 },
    ...esquina(x, z, r, 0),
    ...esquina(x, -z, r, RECTO),
    ...esquina(-x, -z, r, 2 * RECTO),
    ...esquina(-x, z, r, 3 * RECTO),
  ]);
  const [primero, ultimo] = [camino[0], camino.at(-1)];
  if (primero && ultimo && Math.hypot(primero.x - ultimo.x, primero.z - ultimo.z) < 1e-6) camino.pop();
  return camino;
}

/** Recorrido en U, abierto hacia -Z, con el fondo en +Z. */
export function caminoEnU(ancho: number, fondo: number, radio: number): Camino {
  const r = Math.max(0.005, Math.min(radio, ancho / 2, fondo));
  const [x, z] = [ancho / 2 - r, fondo / 2 - r];
  return sinRepetir([
    { x: -ancho / 2, z: -fondo / 2, nx: -1, nz: 0 },
    ...esquina(-x, z, r, -RECTO),
    ...esquina(x, z, r, 0),
    { x: ancho / 2, z: -fondo / 2, nx: 1, nz: 0 },
  ]);
}

const entre = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);

export const largoDeCamino = (camino: Camino): number =>
  camino.reduce((n, p, i) => n + entre(camino[i - 1] ?? p, p), 0);

/** Punto a `metros` del inicio. */
export function enCamino(camino: Camino, metros: number): Paso {
  let falta = metros;
  for (let i = 1; i < camino.length; i++) {
    const [a, b] = [camino[i - 1], camino[i]];
    if (!a || !b) break;
    const largo = entre(a, b);
    if (falta <= largo) {
      const k = Math.max(0, falta / (largo || 1));
      const [nx, nz] = [a.nx + (b.nx - a.nx) * k, a.nz + (b.nz - a.nz) * k];
      const n = Math.hypot(nx, nz) || 1;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, nx: nx / n, nz: nz / n };
    }
    falta -= largo;
  }
  return camino.at(-1) ?? { x: 0, z: 0, nx: 0, nz: 1 };
}

/** Pedazo del recorrido, en metros desde el inicio. */
export function tramoDe(camino: Camino, desde: number, hasta: number): Camino {
  let van = 0;
  const medio = camino.filter((p, i) => {
    van += entre(camino[i - 1] ?? p, p);
    return van > desde + 1e-6 && van < hasta - 1e-6;
  });
  return [enCamino(camino, desde), ...medio, enCamino(camino, hasta)];
}
