import { expect, test } from 'vitest';
import { aLetras, codigoButaca, codigoSilla, nombreDeCopia, prefijoDeTipo, tomarCodigo } from './codigos';
import { documentoNuevo } from './documentoNuevo';

test('letras de sector después de la Z', () => {
  expect([1, 26, 27, 52, 53, 702, 703].map(aLetras)).toEqual(['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
});

test('formato de mesa, silla y butaca', () => {
  expect(prefijoDeTipo('mesa.redonda')).toBe('M');
  expect(prefijoDeTipo('barra.recta')).toBe('BAR');
  expect(codigoSilla('VIP-A/M5', 3)).toBe('VIP-A/M5/S3');
  expect(codigoButaca('ESTE', 12, 8)).toBe('ESTE/F12/B08');
});

test('mil códigos seguidos sin repetir', () => {
  const doc = documentoNuevo({ nombre: 'P' });
  const codigos = Array.from({ length: 1000 }, () => tomarCodigo(doc, 'M-', 'numeros'));
  expect(new Set(codigos).size).toBe(1000);
});

test('la copia cambia el número del nombre, no un nombre propio', () => {
  expect(nombreDeCopia('Mesa 3', 'A/M3', 'A/M7')).toBe('Mesa 7');
  expect(nombreDeCopia('Mesa 13', 'A/M3', 'A/M7')).toBe('Mesa 13');
  expect(nombreDeCopia('Escenario', 'ESC-1', 'ESC-2')).toBe('Escenario');
});
