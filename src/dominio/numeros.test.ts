import { describe, expect, it } from 'vitest';
import { escribirNumero, leerNumero } from './numeros';

describe('leerNumero', () => {
  it.each([
    ['1,5', 1.5],
    ['1.5', 1.5],
    [' 1,5 m ', 1.5],
    [',5', 0.5],
    ['2,', 2],
    ['-2,25', -2.25],
    ['45°', 45],
    ['1,239', 1.24],
    ['0', 0],
  ])('lee %s', (texto, valor) => {
    expect(leerNumero(texto)).toBe(valor);
  });

  it.each(['', 'm', 'abc', '1,2,3', '1-2', '1e5', '-'])('rechaza "%s"', (texto) => {
    expect(leerNumero(texto)).toBeNull();
  });

  it('en cantidades enteras el punto separa miles', () => {
    expect(leerNumero('1.500', 0)).toBe(1500);
    expect(leerNumero('12', 0)).toBe(12);
  });
});

it('lo que se muestra se puede volver a leer', () => {
  expect(escribirNumero(1.5)).toBe('1,5');
  for (const n of [0.25, 12, 1500.75, -3.1]) expect(leerNumero(escribirNumero(n))).toBe(n);
  expect(leerNumero(escribirNumero(25000, 0), 0)).toBe(25000);
});
