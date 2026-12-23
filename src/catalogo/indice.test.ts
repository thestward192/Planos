import { expect, test } from 'vitest';
import { textos } from '../textos/es';
import { CATALOGO } from './indice';

const { campos } = textos;

test.each([...CATALOGO.values()].map((def) => [def.tipo, def] as const))('%s está completa', (_, def) => {
  for (const { base, min, max, paso } of Object.values(def.medidas)) {
    expect(paso).toBeGreaterThan(0);
    expect(base).toBeGreaterThanOrEqual(min);
    expect(base).toBeLessThanOrEqual(max);
  }
  // Todo lo que muestra el panel tiene su nombre en es.ts
  expect(campos.familias).toHaveProperty(def.familia);
  for (const clave of Object.keys(def.medidas)) expect(campos.medidas).toHaveProperty(clave);
  for (const clave of Object.keys(def.opciones)) expect(campos.opciones).toHaveProperty(clave);
  for (const [clave, valores] of Object.entries(def.estilos)) {
    expect(campos.estilos).toHaveProperty(clave);
    for (const valor of valores) {
      expect(campos.valores).toHaveProperty(valor);
      if (def.muestras?.[clave]) expect(def.muestras[clave]).toHaveProperty(valor);
    }
  }
});
