# Calidad 3D

El aspecto de `referencia/capturas/` está **aprobado por el dueño** (la escena y el plano, no los paneles que salen en ellas). Conservá estos valores; cambialos solo si una captura lo justifica.

## Salida
- Tono ACES; exposición 1,12 de noche y 0,8 de día.
- `EffectComposer` en HalfFloat con 4 muestras → escena → brillo → `OutputPass`.
- Brillo (`UnrealBloomPass`): radio 0,55, umbral 1, fuerza 0,42 de noche y 0,05 de día; 20 % de eso en el plano.
- Sombras `PCFSoft`: sol 2048, foco 1024, `normalBias` 0,03.

## Luces
| Luz | Noche | Día | Plano |
|---|---|---|---|
| Hemisferio | 0,55 | 1,5 | 1,5 |
| Sol o luna | 0,42 `#8fb4d8` | 3,6 `#fff1da` | 1,2 |
| Reflejo de ambiente | 0,27 | 0,5 | 0,6 |
| Foco al DJ | 1900 `#ffe4c4` | 120 | 0 |
| Barridos al público (2) | 900 | 0 | 0 |
| Resplandor de pantalla | 70 | 0 | 0 |
| Velas (grupo de 3) | 3,4 `#ffb070` | 0 | 0 |

Las velas reales van a las 3 mesas más cercanas a la cámara; las demás usan solo material brillante. Neblina 0,007, apagada en el plano.

## Materiales
Se comparten desde un kit: aluminio, negro mate, tarima, tela, latón, acero, vidrio, madera y telas con `sheen`. Nada de colores puros ni plástico gris por defecto. Aristas redondeadas en todo lo que se ve de cerca.

## Haces y pantallas
- Haz: cono abierto, mezcla aditiva, se desvanece a lo largo y hacia el borde. No es una luz real.
- Pantalla: shader animado con dos colores del tema. Opción de imagen o logo del usuario.
- Sin destellos rápidos: nada parpadea más de 3 veces por segundo.

## Composición
- Cielo con degradado, estrellas y montañas en un solo shader.
- Entorno alrededor del terreno para que nunca se vea vacío.
- Vista 3D inicial en ángulo de tres cuartos, con el escenario y al menos una mesa completos dentro del área libre de paneles.

## Cámara
La transición interpola el encuadre (distancia × tangente del lente), no la distancia sola. Ajustá `near` según la distancia; si no, el plano parpadea.

## Comprobación
`npm run capturas` guarda plano, 3D noche, 3D día, caminar y sentarse a 1100 × 720. Compará con la referencia y revisá:
- [ ] Ninguna pieza flota, se atraviesa o parpadea.
- [ ] Nada quemado en blanco cerca de velas o pantallas.
- [ ] El escenario se lee bien de noche y de día.
- [ ] Las piezas no quedan tapadas por el panel.

En equipos sin tarjeta gráfica, Playwright necesita `--use-angle=swiftshader --enable-unsafe-swiftshader`; con el bucle detenido, dibujá solo los cuadros que se van a capturar.

## Render final (fase 5)
Misma escena en alta resolución con más muestras, sombras de 4096 y salida de 3840 × 2160. Se genera en el navegador por partes para no agotar memoria. Un render con trazado de rayos es una mejora posterior.
