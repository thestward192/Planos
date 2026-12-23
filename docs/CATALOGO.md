# Catálogo de piezas

## Contrato
Cada pieza es un archivo que exporta:
```ts
export default definirPieza({
  tipo: 'mesa.redonda', familia: 'mesas', nombre: 'Mesa redonda',
  medidas: { diametro: { base: 1.5, min: .9, max: 2.4, paso: .1, unidad: 'm' } },
  estilos: { tela: ['coral', 'esmeralda', 'hueso', 'noche'] },
  opciones: { cordon: true },
  huella: (p) => Huella,              // espacio que ocupa en el piso, con sillas
  asientos: (p) => Asiento[],         // posición, giro y altura de cada puesto
  asientoBase: { tipo: 'asiento.sillon', cantidad: 6, disposicion: 'repartidas' },
  choque: (p) => Huella,              // opcional: contra qué se choca al caminar
  construir: (p, kit) => Grupo,       // geometría; kit = materiales y ayudas compartidas
  materialesLista: (p) => Renglon[],  // para cotizar
});
```
El tipo exacto está en `src/catalogo/contrato.ts`. `Grupo` es `{ raiz, animar?, verHaces?, iluminacion?, mira?, vela? }`: la pieza dice dónde irían las luces y el motor pone ahí su grupo fijo. Una silla define además `partes(estilo, kit)`, que el motor repite por instancias. Geometría repetida: `kit.geo(clave, crear)`. Partes fijas de una pieza grande: `fundir()`.

El panel de edición se arma solo con `medidas`, `estilos` y `opciones`. Sus nombres visibles van en `textos.campos` y `muestras` da los colores de cada estilo. **Agregar una pieza no debe requerir cambios en la interfaz.**

`soloCon: { altoTarima: 'tarima' }` esconde una medida o estilo mientras su opción esté apagada. Las opciones comunes de las mesas están en `partes/vestir.ts`; una mesa de cuatro lados se declara con `mesaRecta()` y un conjunto con sofá propio con `mesaConSofa()` (sus puestos son `integrado`: no lleva sillas aparte). Cada asiento dice su `altoAsiento`, que usa la vista Sentarse.

`npm run miniaturas` hace la imagen de cada pieza en `public/miniaturas/`. Hay que correrlo al crear o cambiar una pieza y guardar las imágenes en Git; una prueba avisa si falta alguna.

Las sillas son piezas independientes: la mesa solo da las posiciones y se le puede poner cualquier silla.

Medidas iniciales aproximadas; todas se ajustan. ★ = ya existe en `referencia/piezas.js`.

## Escenarios
| Tipo | Ancho × fondo × alto (m) | Detalle |
|---|---|---|
| Tarima pequeña | 4 × 3 × 0,4 | Sin estructura, dos parlantes |
| Mediano DJ ★ | 12 × 8 × 1,2 | Estructura, pantallas, luces y sonido |
| Festival | 20 × 14 × 1,8 | Techo, alas laterales, pantallas a los lados |
| Pasarela en T | 12 × 8 + 3 × 10 | Pasarela ajustable |
| Central 360° | 10 × 10 × 1,2 | Pantallas colgantes, público alrededor |
| Teatro | 12 × 9 × 1 | Boca, telón y laterales |
| Pantalla de cine | 14 × 6 | Solo pantalla curva o recta |

Partes que se encienden y ajustan por separado: estructura, techo, pantallas (cantidad y tamaño), sonido, luces, cabina DJ, banda, gradas y baranda.

## Mesas
| Tipo | Medida | Sillas |
|---|---|---|
| Redonda ★ | Ø 1,5 | 6 |
| Cuadrada | 0,9 × 0,9 | 4 |
| Rectangular | 1,8 × 0,8 | 6 |
| Imperial | 4 × 1,1 | 14 |
| Coctelera alta | Ø 0,7, alto 1,1 | 0 a 4 bancos |
| Lounge VIP | Conjunto 2,9 × 2,6, mesa baja 1,2 × 0,6 | Sofá en U para 8 |
| Reservado | Conjunto 2,4 × 2 | Sillón curvo para 6 |

Opciones: cordón ★, alfombra, mantel, centro de mesa, tarima propia de 0,2 a 0,6 m, número visible.

## Asientos
Sillón bajo ★, plegable, Tiffany, Crossback, banco alto, sofá de 2 y de 3, puf, butaca de cine, butaca de teatro, asiento de estadio, gradería sin respaldo, y espacio para silla de ruedas con su acompañante.

Cada una define ancho, fondo, alto de asiento, telas y versión simple para verse de lejos.

## Graderías y estadio
Bloque recto, bloque curvo, esquina, anillo completo, palco y platea retráctil. Se ajustan filas, puestos, elevación, curva, pasillos, vomitorios y niveles.

**Asistente de estadio:** cancha (fútbol 105 × 68, baloncesto 28 × 15 o personalizada), lados con gradería, niveles, filas, elevación y sectores por lado. Genera sectores normales que luego se editan uno por uno. Para conciertos se le agrega escenario y zona en cancha.

## Servicios
Barra recta, en L y en isla; baños portátiles y accesibles; entrada con filas; salida de emergencia; vallas; cabina de control; camerino; carpa; food truck; puesto médico; generador; guardarropa; rampa.

## Ambiente
Guirnaldas ★, palmeras ★, árboles, setos, torres de luz, bola de espejos, alfombra, arco de entrada, estandarte con logo propio y siluetas de público.

## Pisos y entornos
Lastre ★, zacate, concreto, adoquín, madera, alfombra. Entorno: montañas ★, ciudad, playa, salón cerrado con paredes y techo que se esconden al girar.

## Plantillas
| Plantilla | Contiene |
|---|---|
| Lote con DJ | Escenario mediano, VIP A, B y C con 8 mesas cada uno, general de pie, 2 barras |
| Discoteca | Local 20 × 15, DJ, pista, 10 reservados, barra larga |
| Boda | 15 mesas redondas, mesa principal, pista y tarima pequeña |
| Teatro | 300 butacas en 3 bloques y escenario de teatro |
| Cine | 120 butacas en 10 filas y pantalla |
| Estadio | Cancha y 4 lados con gradería |

Las plantillas son documentos normales en JSON, sin código especial.

## Lista de control para cada pieza nueva
- [ ] Se reconoce de lejos y resiste verse de cerca.
- [ ] Medidas reales; al cambiarlas nada se atraviesa ni se deforma raro.
- [ ] Bordes suavizados y materiales del kit.
- [ ] Origen al centro y sobre el piso; el frente mira a +Z.
- [ ] Huella correcta en el plano.
- [ ] Usa instancias si se repite y no agrega luces reales.
- [ ] Miniatura generada con `npm run miniaturas`.
