# Interfaz: estilo iPhone

Que se sienta como una app nativa de Apple: oscura, neutra, suave y con pocas opciones a la vista. Se toma el lenguaje, no se copian iconos ni pantallas de Apple.

## Distribución
```
┌───────────────────────────────────────────────────────────┐
│ ‹ Proyectos   Nombre del evento ▾      ↶ ↷  Exportar      │
├──────────────┬────────────────────────────────────────────┤
│ CONFIGURACIÓN│                                            │
│ [Agregar|Editar|Resumen]        PLANO / 3D                │
│              │                                            │
│ listas       │                                            │
│ agrupadas    │            ( Plano 3D Caminar Sentarse )   │
└──────────────┴────────────────────────────────────────────┘
```
- **Izquierda:** configuración, 340 px, se puede esconder.
- **Derecha:** el plano o el 3D ocupa todo lo demás. Es lo más importante de la pantalla.
- El selector de vista flota abajo, centrado en el área del plano.
- **Tablet vertical (744 a 1023 px):** el panel es una hoja inferior con tres alturas (asomada, media, completa) que se arrastra con el dedo.
- **Celular (menos de 744 px):** modo reducido. Permite abrir un proyecto, verlo en Plano y 3D, caminar, sentarse, mover, girar, duplicar, eliminar y cambiar la cantidad de sillas. Lo demás muestra "Para esto usá una computadora o tablet".

## Panel izquierdo
**Agregar:** buscador y secciones: Escenario, Sectores, Mesas, Sillas, Graderías, Servicios, Ambiente y Mis piezas. Cada pieza muestra miniatura, nombre y medida base. Se arrastra al plano o se toca para ponerla en el primer espacio libre.

**Editar:** cambia según lo seleccionado:
- Nada: datos del lugar (tipo, medidas, piso, hora, reglas).
- Una pieza: tipo, medidas, estilo, opciones, posición y giro.
- Un sector: forma, contenido, cantidad, separación, color y precio.
- Varias: alinear, distribuir, agrupar y las propiedades en común.

Arriba siempre está **Tipo**, que cambia una mesa redonda por cuadrada, o una silla por otra, sin perder posición ni medidas compatibles.

**Resumen:** mesas, sillas y aforo por sector, avisos, materiales e ingreso estimado. Tocar un aviso lleva al objeto.

## Componentes
| Componente | Detalle |
|---|---|
| Lista agrupada | Tarjeta `--tarjeta` de radio 12, filas de 44 px, líneas finas con sangría, título gris encima |
| Fila | Etiqueta izquierda, valor `--texto2` a la derecha, `›` si abre otra pantalla |
| Selector segmentado | Fondo `--relleno`; la opción activa es una pastilla `--pastilla` que se desliza |
| Interruptor | 51 × 31 |
| Medida | Deslizador más número tocable para escribirlo. Acepta `1,5` y `1.5` |
| Cantidad | Botones − y + con el número |
| Hoja inferior | Radio 20 arriba, agarradera, se cierra al arrastrar |
| Menú contextual | Clic derecho o toque sostenido: Duplicar, Bloquear, Guardar en Mis piezas, Eliminar |
| Aviso breve | Pastilla arriba, con Deshacer cuando aplica |

## Valores visuales
```css
/* oscuro: tema por defecto */
--fondo:#0E0F11; --tarjeta:#1A1C1F; --elevado:#25282C;
--texto:#F4F4F2; --texto2:#A9ADB2;
--linea:rgba(255,255,255,.10); --relleno:rgba(255,255,255,.09);
--acento:#EDE8DF; --sobre-acento:#17191C;
--bien:#5CC98A; --aviso:#F0B45A; --error:#FF6B5E;
--pastilla:#3A3E43; --apagado:#6C7177;
/* claro: opcional */
--fondo:#F2F2F3; --tarjeta:#FFFFFF; --elevado:#FFFFFF;
--texto:#1A1C1F; --texto2:#5F6368;
--linea:rgba(20,22,25,.14); --relleno:rgba(20,22,25,.08);
--acento:#1F2226; --sobre-acento:#FFFFFF;
--bien:#1E7B34; --aviso:#8A5200; --error:#C4210F;
--pastilla:#FFFFFF; --apagado:#8B8F94;
```
- La interfaz es neutra: el color lo ponen las luces y las telas del evento.
- `--apagado` es el interruptor apagado y el riel del deslizador. El rojo va sobre `--tarjeta` o `--fondo`, no sobre `--relleno` (en claro no llega a AA).
- Un solo botón principal por pantalla. Verde, naranja y rojo solo comunican estado.
- La selección en el plano lleva línea hueso con borde grafito fino.
- El coral no se usa en la interfaz; sí queda como color de tela y de luces.
- Letra: `-apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif`. No se incluye el archivo de San Francisco en la app.
- Tamaños: título 22/700, cuerpo 16/400, secundario 14/400, mínimo 13. Números tabulares.
- Espacios en múltiplos de 4. Margen 16.
- Lo que flota sobre el plano usa material translúcido: `background:rgba(26,28,31,.72); backdrop-filter:blur(20px) saturate(180%)`. Solo en barras pequeñas, porque sobre el 3D consume. Con transparencia reducida, fondo sólido.
- Sombras suaves; sin bordes gruesos, degradados ni brillos.
- Movimiento: 250 a 350 ms con `cubic-bezier(.32,.72,0,1)`. Presionar reduce a 0,97. Con movimiento reducido, sin animación.

## Reglas de uso
- Objetivos táctiles de 44 px o más, foco visible y contraste AA.
- Mostrar lo básico primero; lo demás dentro de "Más opciones".
- Todo se hace también con teclado: flechas mueven 0,25 m, Shift + flechas 1 m, Supr elimina, Ctrl/⌘ Z deshace, D duplica, R gira 15°, Esc suelta.
- Los textos dicen qué pasa: "Ya no caben más mesas de 1,5 m en VIP A", no "Error de validación".
- Eliminar no pide confirmación si se puede deshacer.
- Pantalla vacía: "Empezá por el escenario" con el botón para agregarlo.
