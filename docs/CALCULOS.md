# Cálculos y avisos

Funciones puras en `src/dominio/calculos`, todas con pruebas.

> Todos los valores son **guías ajustables**. No representan ninguna norma. El aforo y las salidas oficiales los define un profesional o la autoridad local, y la app lo dice en Resumen y en el PDF.

## Reglas por defecto (`documento.reglas`)
| Regla | Valor |
|---|---|
| Personas de pie por m² | 2 (rango 0,5 a 4) |
| Espacio por silla en el borde | 0,68 m |
| Fondo de silla en uso | 0,85 m desde el borde de la mesa |
| Pasillo entre mesas | 0,6 m |
| Pasillo principal | 1,2 m |
| Distancia mínima al escenario | 2 m |

## Mesas
- Radio donde van las sillas: `diametro/2 + 0,30`.
- Sillas máximas en mesa redonda: `floor(2π · radio / 0,68)`.
- Huella: círculo de radio `diametro/2 + 0,85`; con cordón, `+ 0,33`.
- Llenado en cuadrícula: `n = floor((lado + pasillo) / (huella + pasillo))` por eje, y luego se descartan las que no caben completas en la forma.

Casos de prueba, sector de 12 × 10 m, mesa de 1,5 m sin cordón (huella 3,2 m), sin margen:
- Pasillo 0: 3 × 3 = **9 mesas**.
- Pasillo 0,6: 3 × 2 = **6 mesas**.
- Mesa de 1,5 m: máximo **9 sillas**. Mesa de 1 m: máximo **7**.

## Público de pie
`floor(área útil × personas por m²)`. Al área se le restan escenario, mesas, servicios y pasillos que estén encima. Prueba: 20 × 30 m libres a 2 por m² = **1.200**.

El Resumen separa aforo sentado, de pie y total.

## Butacas
Largo de fila = `puestos × ancho + suma de pasillos`. En filas curvas, el ancho se mide sobre el arco. La altura de la fila `i` es `i × elevación`.

## Visibilidad de cada puesto (0 a 100)
1. **Bloqueo:** rayos desde los ojos a 9 puntos del escenario y la pantalla. Porcentaje sin obstáculos.
2. **Ángulo:** baja al pasar de 45° respecto al frente y llega a 0 a 100°.
3. **Distancia:** según el ancho del escenario.
4. **Cabeza de adelante** en gradería: `C = D(N+R)/(D+T) − R`, donde D y R son la distancia horizontal y la altura de los ojos de la persona de adelante respecto al punto que se mira, N la elevación entre filas y T el fondo de fila. Meta inicial ajustable: 0,09 m.

Resultado: 0,45 bloqueo + 0,30 ángulo + 0,25 distancia; si C no cumple, se resta hasta 20. Los obstáculos se simplifican a cajas para que sea rápido.

## Avisos
| Nivel | Ejemplo |
|---|---|
| Rojo | Pieza encimada, fuera del terreno o tapando una salida |
| Naranja | Pasillo angosto, mesa muy cerca del escenario, ningún puesto accesible |
| Gris (informativo) | Sin baños, sin barra, sector vacío |

Cada aviso trae texto, objeto y, cuando se puede, un botón que lo corrige.

## Ingreso estimado
Suma de cada sector: `precio × mesas, puestos o personas`. Etiqueta: "Máximo si se vende todo".
