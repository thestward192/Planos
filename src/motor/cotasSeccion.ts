import { ladosMedidos } from '../dominio/contorno';
import { enArco, enTerreno, SECCION } from '../dominio/forma';
import { cajaDe, tramosDentro } from '../dominio/geometria';
import type { Punto } from '../dominio/tipos';
import type { DatoMedido } from '../estado/medidas';
import { type Cota, enMetros, linea } from './cotas';
import type { SeccionMontada } from './secciones';

const AFUERA = 0.9;

/** Adentro y cerca del fondo, donde estorba menos a las mesas. Sirve para cualquier forma. */
function lugarDelNombre(contorno: Punto[]): Punto {
  const { minX, maxX, minZ, maxZ } = cajaDe(contorno);
  const z = minZ + Math.min(1, (maxZ - minZ) / 3);
  const [tramo] = tramosDentro(contorno, 'z', z).sort(([a, b], [c, d]) => d - c - (b - a));
  return { x: tramo ? (tramo[0] + tramo[1]) / 2 : (minX + maxX) / 2, z };
}

/** Nombre de la sección y, si está sola en la selección, sus medidas para tocarlas y escribirlas. */
export function cotasDeSeccion({ sector, lugar, contorno }: SeccionMontada, sola: boolean): Cota[] {
  const nombre: Cota = { centro: lugarDelNombre(contorno), texto: sector.nombre };
  if (!sola) return [nombre];
  const { id, contorno: forma, bloqueado, borde } = sector;
  const en = (x: number, z: number) => enTerreno([{ x, z }], lugar)[0] ?? lugar;
  const editar = (dato: DatoMedido, valor: number, { min, max }: { min: number; max: number }): Pick<Cota, 'editar'> =>
    (bloqueado ? {} : { editar: { dato, valor, min, max } });
  const medida = (clave: Extract<DatoMedido, { t: 'seccion' }>['clave'], valor: number, limites: { min: number; max: number }) =>
    editar({ t: 'seccion', id, clave }, valor, limites);

  if (forma.t === 'rect') {
    const [w, d] = [forma.ancho / 2, forma.fondo / 2];
    return [
      nombre,
      linea(en(-w, d + AFUERA), en(w, d + AFUERA), enMetros(forma.ancho), medida('ancho', forma.ancho, SECCION.lado)),
      linea(en(-w - AFUERA, -d), en(-w - AFUERA, d), enMetros(forma.fondo), medida('fondo', forma.fondo, SECCION.lado)),
    ];
  }
  if (forma.t === 'circulo') {
    const { radio } = forma;
    const { min, max } = SECCION.radio;
    return [nombre, linea(en(-radio, radio + AFUERA), en(radio, radio + AFUERA), `Ø ${enMetros(radio * 2)}`,
      medida('diametro', radio * 2, { min: min * 2, max: max * 2 }))];
  }
  if (forma.t === 'arco') {
    const { radioInt, radioExt, desde, hasta } = forma;
    const sobre = (radio: number) => {
      const p = enArco(radio, (desde + hasta) / 2);
      return en(p.x, p.z);
    };
    return [
      nombre,
      { centro: sobre(radioExt + 1.4), texto: `Radio ${enMetros(radioExt)}`, ...medida('radioExt', radioExt, { min: radioInt + SECCION.grueso, max: SECCION.radio.max }) },
      { centro: sobre(Math.max(0, radioInt - 1.4)), texto: `Radio ${enMetros(radioInt)}`, ...medida('radioInt', radioInt, { min: 0, max: radioExt - SECCION.grueso }) },
    ];
  }
  return [nombre, ...ladosMedidos(contorno).map(({ desde, hasta, largo, afuera }, indice) => {
    const correr = (p: Punto) => ({ x: p.x + afuera.x * AFUERA, z: p.z + afuera.z * AFUERA });
    // Con cinta o valla, el número dice qué lado es en el panel
    const texto = borde ? `${String(indice + 1)} · ${enMetros(largo)}` : enMetros(largo);
    return linea(correr(desde), correr(hasta), texto, editar({ t: 'ladoDeSeccion', id, indice }, largo, SECCION.lado));
  })];
}
