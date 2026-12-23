import { mesaRecta } from '../partes/mesaRecta';

export default mesaRecta({
  tipo: 'mesa.rectangular',
  nombre: 'Mesa rectangular',
  ancho: { base: 1.8, min: 1.2, max: 3, paso: 0.1, unidad: 'm' },
  fondo: { base: 0.8, min: 0.6, max: 1.2, paso: 0.05, unidad: 'm' },
  sillas: 6,
});
