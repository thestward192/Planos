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

### Secciones que tiene que poder armar
Ejemplo del dueño: `referencia/secciones/plano-por-secciones.webp`. Es referencia de **qué se puede armar**, no de aspecto ni de interfaz.
- En un mismo evento conviven secciones distintas: mesas VIP al frente, zonas de pie a los lados y bloques de butacas al centro y en diagonal.
- Cualquier sección cambia de forma: rectangular, circular, en arco o libre, con esquinas que se agregan, mueven y quitan. Ninguna obliga a usar un cuadrado.
- Cada sección tiene nombre, color y tipo de contenido visibles en el plano, y todo se puede cambiar después de creada.
- **Borde de la sección:** ninguno, cinta con postes, cordón VIP, valla o baranda. Sigue la forma, se elige qué lados lo llevan y se le abren entradas con ancho ajustable. Una zona de pie nueva sale con cinta.
- **Bloques de butacas:** se giran, se recortan con la forma de la sección y dejan libre lo que haya encima (columnas, consola). Los números de fila se ven a ambos lados.
- **Numeración seguida entre bloques:** el bloque izquierdo va de 1 a 9 y el derecho sigue de 10 a 18, con las mismas filas.
- Las secciones elevadas (balcones, tarimas VIP) tienen altura de piso.

## Terreno
El lugar también se define y se ajusta: rectangular (se estira de los lados y esquinas) o libre (se mueven, agregan y quitan esquinas). El largo de cada lado se toca para escribirlo. Se edita con el botón Ajustar terreno, para no moverlo sin querer.

## Avisos en el plano
Una pieza encimada o fuera del terreno se marca en rojo con texto en el panel. **Nunca se impide** poner algo: se avisa y la persona decide.

## Historial
100 pasos. Un arrastre, un deslizador o un llenado es un solo paso. Cambiar de vista o seleccionar no cuenta.

## Vistas
- **Plano → 3D:** la cámara baja mientras abre el lente y las piezas crecen desde el piso, en 1,5 s.
- **3D:** tocar selecciona; arrastrar lo seleccionado lo mueve.
- **Caminar:** ojos a 1,70 m, 2,6 m/s, choca con piezas, teclado y botones táctiles.
- **Sentarse:** ojos a 1,22 m en un asiento a nivel del piso, más la elevación de la fila. Se elige el puesto tocándolo en el plano o con "Otra silla".
