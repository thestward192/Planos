import { expect, test } from 'vitest';
import { horaATexto, textoAHora } from './hora';

test('la hora va y vuelve, minuto por minuto', () => {
  for (let m = 0; m < 1440; m++) expect(horaATexto(textoAHora(horaATexto(m / 60)) ?? -1)).toBe(horaATexto(m / 60));
  expect(horaATexto(21.5)).toBe('21:30');
  expect(horaATexto(24)).toBe('00:00');
  expect(textoAHora('')).toBeNull();
});
