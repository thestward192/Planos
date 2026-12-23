import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { textos } from './es';

test('el nombre de la app se define en un solo lugar', () => {
  const archivos = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((ruta) => /\.(ts|tsx|css)$/.test(ruta))
    .map((ruta) => `src/${ruta.replaceAll('\\', '/')}`);
  const conNombre = [...archivos, 'index.html'].filter((ruta) =>
    readFileSync(ruta, 'utf8').includes(textos.nombreApp),
  );
  expect(conNombre).toEqual(['src/textos/es.ts']);
});
