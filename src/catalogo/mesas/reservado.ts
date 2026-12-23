import { mesaConSofa } from '../partes/mesaConSofa';

const PROFUNDIDAD = 0.62;

/** Sillón curvo con mesa redonda. Ancho y fondo son del conjunto. */
export default mesaConSofa({
  tipo: 'mesa.reservado',
  nombre: 'Reservado',
  ancho: { base: 2.4, min: 2.1, max: 3.6, paso: 0.1, unidad: 'm' },
  fondo: { base: 2, min: 1.6, max: 3, paso: 0.1, unidad: 'm' },
  alto: { base: 0.72, min: 0.6, max: 0.8, paso: 0.02, unidad: 'm' },
  puestos: 6,
  opciones: { cordon: true },
  sofa: (ancho, fondo) => ({ ancho, fondo, profundidad: PROFUNDIDAD, esquina: Math.min(ancho / 2, fondo) }),
  mesa: (s) => {
    const libre = s.ancho / 2 - PROFUNDIDAD;
    const diametro = Math.min(2 * (libre - 0.14), s.fondo - PROFUNDIDAD - 0.2);
    return { ancho: diametro, fondo: diametro, z: s.fondo / 2 - PROFUNDIDAD - 0.14 - diametro / 2, radio: diametro / 2 };
  },
});
