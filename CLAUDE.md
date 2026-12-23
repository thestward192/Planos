# Diseñador de eventos

App web para diseñar lugares y eventos: se arma en un plano 2D con medidas reales y se recorre en 3D. Usuario: organizador sin conocimientos técnicos. Interfaz en español de Costa Rica (vos), oscura y neutra. Editor para computadora y tablet; en celular solo ver, recorrer y cambios simples.

**Alcance actual: solo el diseñador.** La venta de entradas es la parte 2: no la construyas, solo respetá los códigos únicos de `docs/MODELO_DATOS.md`.

## Cómo trabajar (leé esto siempre, lo demás solo cuando toque)
1. Abrí `tareas/ESTADO.md` y tomá la primera tarea pendiente. **Una tarea por sesión.**
2. Leé solo esa tarea en su archivo de fase y los documentos que ella nombra. No leas todos los `docs/`.
3. Antes de escribir, decí en 3 a 6 líneas qué archivos vas a tocar.
4. Implementá, corré las comprobaciones de la tarea y corregí.
5. Marcá la tarea en `ESTADO.md` con una línea de notas útiles para la siguiente. Hacé un commit y pará.

## Reglas de ahorro
- No leas `referencia/index.html` completo: usá `referencia/MAPA.md` y leé solo el rango de líneas.
- Buscá con grep antes de abrir archivos. No vuelvas a leer lo que acabás de escribir.
- Editá por partes; no reescribas archivos enteros para cambios pequeños.
- Ningún archivo de código pasa de unas 300 líneas. Una pieza del catálogo = un archivo.
- Máximo 2 capturas por comprobación visual. Si un cambio no se ve, no tomés capturas.
- No agregués librerías fuera de `docs/ARQUITECTURA.md` sin preguntar.
- Si algo falla dos veces por la misma causa, pará y explicá el problema.

## Reglas que no se rompen
- Medidas en metros, ángulos en grados al guardar. X = derecha, Z = hacia el público, Y = altura.
- 2D y 3D salen del mismo documento y de la misma escena. Nunca dos versiones de los datos.
- `src/motor` y `src/dominio` no importan React.
- Todo cambio del usuario pasa por el almacén y se puede deshacer.
- Toda medida visible es editable, con mínimo, máximo y unidad.
- La calidad visual mínima es la de `referencia/capturas/`. Valores en `docs/CALIDAD_3D.md`.
- Los avisos de aforo y seguridad son una guía; la app lo dice y nunca promete cumplimiento legal.

## Comandos
`npm run dev` · `npm run check` (tipos + lint + pruebas) · `npm run capturas` · `npm run miniaturas` (al crear o cambiar piezas)

## Documentos
| Archivo | Cuándo leerlo |
|---|---|
| `docs/PRODUCTO.md` | Dudas de alcance o de flujo |
| `docs/ARQUITECTURA.md` | Crear carpetas, librerías, rendimiento |
| `docs/MODELO_DATOS.md` | Tocar datos, guardar, importar |
| `docs/UI_ESTILO.md` | Cualquier cosa de interfaz |
| `docs/EDITOR_PLANO.md` | Selección, arrastre, sectores, guías |
| `docs/CATALOGO.md` | Crear o cambiar piezas y plantillas |
| `docs/CALCULOS.md` | Aforo, llenado, avisos, vista |
| `docs/CALIDAD_3D.md` | Luces, materiales, cámaras |
| `DECISIONES.md` | Algo no está definido |
