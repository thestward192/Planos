import { mesaRecta } from '../partes/mesaRecta';

export default mesaRecta({
  tipo: 'mesa.cuadrada',
  nombre: 'Mesa cuadrada',
  ancho: { base: 0.9, min: 0.7, max: 1.6, paso: 0.1, unidad: 'm' },
  fondo: { base: 0.9, min: 0.7, max: 1.6, paso: 0.1, unidad: 'm' },
  sillas: 4,
});
