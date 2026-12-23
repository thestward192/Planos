import { mesaConSofa } from '../partes/mesaConSofa';

const PROFUNDIDAD = 0.75;

/** Mesa baja, a lo largo, dentro de un sofá en U. Ancho y fondo son del conjunto. */
export default mesaConSofa({
  tipo: 'mesa.lounge',
  nombre: 'Lounge VIP',
  ancho: { base: 2.9, min: 2.5, max: 5, paso: 0.1, unidad: 'm' },
  fondo: { base: 2.6, min: 1.8, max: 5, paso: 0.1, unidad: 'm' },
  alto: { base: 0.45, min: 0.35, max: 0.6, paso: 0.05, unidad: 'm' },
  puestos: 8,
  opciones: { cordon: true, alfombra: true },
  sofa: (ancho, fondo) => ({ ancho, fondo, profundidad: PROFUNDIDAD, esquina: 0.85 }),
  mesa: (s) => {
    // Unos 40 cm para pasar entre el sofá y la mesa
    const fondo = s.fondo - PROFUNDIDAD - 0.65;
    return { ancho: Math.max(0.4, s.ancho - 2 * PROFUNDIDAD - 0.8), fondo, z: s.fondo / 2 - PROFUNDIDAD - 0.4 - fondo / 2, radio: 0.08 };
  },
});
