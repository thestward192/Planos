# Editor del plano

El plano es la escena 3D vista desde arriba con lente cerrado (12°) y piezas aplanadas (escala Y 0,05). Una capa SVG encima dibuja medidas, puntos de control y guías, porque eso debe verse nítido a cualquier acercamiento.

## Gestos
El editor completo es para computadora y tablet; en celular solo aplica lo que permite el modo reducido de `docs/UI_ESTILO.md`.

| Acción | Mouse | Táctil |
|---|---|---|
| Seleccionar | Clic | Toque |
| Varios | Shift + clic, o recuadro desde un espacio vacío | Botón Seleccionar varios |
| Mover pieza | Arrastrar | Arrastrar |
| Mover plano | Espacio + arrastrar o botón central | Dos dedos, o uno desde un espacio vacío |
| Acercar | Rueda, hacia el cursor | Pellizco |
| Entrar a un sector | Doble clic | Doble toque |

Un clic en una mesa dentro de un sector selecciona el **sector**. Con doble clic se entra y se seleccionan mesas; Esc sale.

## Puntos de control
- Rectángulo: 8 puntos para estirar y uno para girar. Shift conserva proporción.
- Círculo: radio. Arco: radio interior, exterior y ángulos.
- Libre: mover vértices; el punto medio de un lado crea otro; Supr lo quita. No se permiten cruces.
- Mientras se estira, se muestran medidas y cuántas mesas caben.
- Tocar una medida permite escribirla.

## Imanes y guías
- Cuadrícula de 0,25 m (opciones: 0,1, 0,5, 1 y sin imán). Alt desactiva todos los imanes por un momento.
- Alineación con centros y bordes cercanos, a 8 px de pantalla.
- Al mover se ven las distancias a los vecinos más próximos y al escenario.
- Giro con imán cada 15°.

## Sectores
- Mover o girar un sector lleva todo su contenido.
- Al cambiar la forma, las mesas automáticas se reacomodan y las fijadas se quedan. Las que quedan afuera se marcan, no se borran.
- Llenado de mesas: cuadrícula, intercalado o curva hacia el escenario; con separación, margen y cantidad exacta o máxima.
- "Mirar al escenario" orienta mesas y butacas.
- Convertir contenido (mesas ↔ butacas ↔ de pie) muestra antes qué va a cambiar.

## Avisos en el plano
Una pieza encimada o fuera del terreno se marca en rojo con texto en el panel. **Nunca se impide** poner algo: se avisa y la persona decide.

## Historial
100 pasos. Un arrastre, un deslizador o un llenado es un solo paso. Cambiar de vista o seleccionar no cuenta.

## Vistas
- **Plano → 3D:** la cámara baja mientras abre el lente y las piezas crecen desde el piso, en 1,5 s.
- **3D:** tocar selecciona; arrastrar lo seleccionado lo mueve.
- **Caminar:** ojos a 1,70 m, 2,6 m/s, choca con piezas, teclado y botones táctiles.
- **Sentarse:** ojos a 1,22 m en un asiento a nivel del piso, más la elevación de la fila. Se elige el puesto tocándolo en el plano o con "Otra silla".
