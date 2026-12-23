# Fase 4: butacas y estadio

## 4.1 Generador de butacas
**Leer:** `docs/MODELO_DATOS.md` (Mesas y butacas), `docs/CALCULOS.md` (Butacas).
**Hacer:** generador puro y siempre igual: filas rectas y curvas, pasillos, elevación, numeración y excepciones. Funciona en secciones de cualquier forma y giro, deja libre lo que tapan columnas u otras piezas, muestra el número de fila a ambos lados y puede seguir la numeración de otro bloque. Dibujo por instancias, selección de un puesto, quitar o cambiar puestos y Web Worker.
**Listo cuando:** la misma regla da siempre los mismos códigos, el archivo de 20.000 butacas pesa menos de 100 KB y se recorre con fluidez. Se pueden armar los bloques del centro y en diagonal de `referencia/secciones/plano-por-secciones.webp`.

## 4.2 Teatro y cine
**Leer:** `docs/CATALOGO.md` (Escenarios, Plantillas).
**Hacer:** sala cerrada con piso inclinado, plantillas de teatro y cine, luz de sala y luz de función.
**Listo cuando:** sentarse en la primera, media y última fila muestra bien el escenario o la pantalla.

## 4.3 Graderías y estadio
**Leer:** `docs/CATALOGO.md` (Graderías y estadio), `docs/ARQUITECTURA.md` (Rendimiento).
**Hacer:** bloques, esquinas, niveles, vomitorios, canchas y asistente de estadio.
**Listo cuando:** el asistente crea un estadio de 20.000 puestos en menos de 3 s, cada sector se edita aparte y las esquinas no se enciman.

## 4.4 Visibilidad por puesto
**Leer:** `docs/CALCULOS.md` (Visibilidad).
**Hacer:** cálculo en Web Worker, mapa de color en el plano y nota del puesto en Sentarse.
**Listo cuando:** una torre delante de un puesto baja su nota y 5.000 puestos se calculan sin congelar la app.
