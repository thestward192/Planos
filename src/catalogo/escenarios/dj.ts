import { Group, Mesh, PlaneGeometry } from 'three';
import { definirPieza, medida, type DefPieza } from '../contrato';
import { coloresDeLuces, LUCES } from '../kit/colores';
import { caja, fundir, V } from '../kit/geometria';
import { crearHaz, crearPantalla } from '../kit/shaders';
import { cabezaMovil } from '../partes/cabezaMovil';
import { cabinaDJ } from '../partes/cabinaDJ';
import { persona } from '../partes/persona';
import { sonido } from '../partes/sonido';
import { estructura, tarima } from '../partes/tarima';
import type { Pieza } from '../../dominio/tipos';

const medidas: DefPieza['medidas'] = {
  ancho: { base: 12, min: 8, max: 18, paso: 0.5, unidad: 'm' },
  fondo: { base: 8, min: 6, max: 11, paso: 0.5, unidad: 'm' },
  alto: { base: 1.2, min: 0.6, max: 2, paso: 0.1, unidad: 'm' },
  torre: { base: 6.5, min: 5, max: 9, paso: 0.5, unidad: 'm' },
};

const leer = (p: Pieza) => ({
  ancho: medida(p, medidas, 'ancho'),
  fondo: medida(p, medidas, 'fondo'),
  alto: medida(p, medidas, 'alto'),
  torre: medida(p, medidas, 'torre'),
});

export default definirPieza({
  tipo: 'escenario.dj',
  familia: 'escenarios',
  nombre: 'Escenario DJ mediano',
  medidas,
  estilos: { luces: ['atardecer', 'tropical', 'hielo'] },
  muestras: { luces: LUCES },
  opciones: {},
  huella: (p) => {
    const { ancho, fondo } = leer(p);
    return { forma: { t: 'rect', ancho: ancho + 4.2, fondo: fondo + 1.9 }, dz: 0.95 };
  },
  choque: (p) => {
    const { ancho, fondo } = leer(p);
    return { forma: { t: 'rect', ancho: ancho + 1.4, fondo: fondo + 1.8 }, dz: 0.5 };
  },

  construir(p, kit) {
    const m = leer(p);
    const { ancho: W, fondo: D, alto: h, torre } = m;
    const arriba = h + torre;
    const colores = coloresDeLuces(p.estilo.luces);
    const [c1, c2] = colores;
    const tz = D / 2 - 0.25;
    const fijo = new Group();
    fijo.add(tarima(kit, W, D, h, c1), estructura(kit, W, D, arriba));

    // Pantallas LED: una central y dos laterales que continúan el dibujo
    const altoP = Math.min(torre - 1.5, W * 0.34);
    const y = h + 0.55 + altoP / 2;
    const z = -D / 2 + 0.7;
    const pantallas = [
      { ancho: W * 0.56, x: 0 },
      { ancho: W * 0.1, x: -W * 0.37 },
      { ancho: W * 0.1, x: W * 0.37 },
    ].map(({ ancho, x }) => {
      const pantalla = crearPantalla(c1, c2, ancho / altoP, x / altoP);
      const imagen = new Mesh(new PlaneGeometry(ancho, altoP), pantalla.material);
      imagen.position.set(x, y, z);
      fijo.add(caja(ancho + 0.1, altoP + 0.1, 0.14, kit.mat.negro, x, y, z - 0.08), imagen);
      return pantalla;
    });

    const frenteCabina = crearPantalla(c1, c2, 2.4 / 0.78);
    pantallas.push(frenteCabina);
    const cabina = cabinaDJ(kit, frenteCabina.material);
    cabina.position.set(0, h, 0.1);
    const dj = persona(kit);
    dj.position.set(0, h, -0.62);
    fijo.add(cabina, dj, sonido(kit, m));
    const raiz = fundir(fijo);

    // Cabezas móviles: colgadas al frente y sobre la tarima al fondo
    const haz1 = crearHaz(c1);
    const haz2 = crearHaz(c2);
    const cabezas: { cabeza: Group; haz: Mesh; base: [number, number] }[] = [];
    const ponerCabeza = (primero: boolean, cuelga: boolean, x: number, yy: number, zz: number, base: [number, number]) => {
      const { raiz: q, cabeza, haz } = cabezaMovil(kit, primero ? c1 : c2, (primero ? haz1 : haz2).material, cuelga);
      q.position.set(x, yy, zz);
      raiz.add(q);
      cabezas.push({ cabeza, haz, base });
    };
    const colgadas = Math.max(4, Math.round(W / 1.9));
    for (let i = 0; i < colgadas; i++) {
      const u = (i / (colgadas - 1)) * 2 - 1;
      ponerCabeza(i % 2 === 0, true, u * (W / 2 - 0.6), arriba - 0.18, tz, [-0.62, u * 0.5]);
    }
    for (let i = 0; i < 4; i++) {
      const u = (i / 3) * 2 - 1;
      ponerCabeza(i % 3 !== 0, false, u * W * 0.44, h, -D / 2 + 1.35, [Math.PI + 0.2, u * -0.45]);
    }

    return {
      raiz,
      animar(t, encendido) {
        for (const pantalla of pantallas) pantalla.animar(t, encendido);
        haz1.encender(encendido);
        haz2.encender(encendido);
        cabezas.forEach(({ cabeza, base: [a, b] }, i) => {
          cabeza.rotation.x = a + Math.sin(t * 0.35 + i * 0.5) * 0.16;
          cabeza.rotation.z = b + Math.sin(t * 0.28 + i * 0.9) * 0.2;
        });
      },
      verHaces(visible) {
        for (const { haz } of cabezas) haz.visible = visible;
      },
      mira: V(0, h + 1.9, 0),
      iluminacion: {
        colores,
        foco: { desde: V(1.5, arriba, D / 2 + 1.5), hacia: V(0, h + 0.8, -0.3) },
        brillo: V(0, h + 2, D / 2 + 0.3),
        barridos: [V(-W * 0.35, arriba - 0.6, D / 2 + 1.3), V(W * 0.35, arriba - 0.6, D / 2 + 1.3)],
        frente: D / 2,
      },
    };
  },
});
