import { mesaRecta } from '../partes/mesaRecta';

export default mesaRecta({
  tipo: 'mesa.imperial',
  nombre: 'Mesa imperial',
  ancho: { base: 4, min: 2.4, max: 10, paso: 0.1, unidad: 'm' },
  fondo: { base: 1.1, min: 0.9, max: 1.6, paso: 0.05, unidad: 'm' },
  sillas: 14,
  opciones: { mantel: true },
});
