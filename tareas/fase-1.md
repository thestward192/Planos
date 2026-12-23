# Fase 1: editor

## 1.1 Pantalla principal y panel automático
**Leer:** `docs/UI_ESTILO.md`.
**Hacer:** panel a la izquierda y plano a la derecha; pestañas Agregar, Editar y Resumen (vacía por ahora); selector de vista; deshacer y rehacer. "Editar" se genera desde la definición de la pieza. La escena se centra en el área libre del panel.
**Listo cuando:** se cambia cualquier medida, estilo u opción de escenario y mesa, y el panel se puede esconder. Agregar un campo a una pieza lo muestra sin tocar la interfaz.

## 1.2 Selección, arrastre, imanes y guías
**Leer:** `docs/EDITOR_PLANO.md` (Gestos, Imanes, Avisos, Historial).
**Hacer:** selección simple y múltiple, recuadro, arrastre, capa SVG con guías y distancias, imán configurable, teclado, menú contextual, arrastrar desde Agregar al plano.
**Listo cuando:** un arrastre es un solo paso de deshacer, el imán funciona a cualquier acercamiento y en táctil no se confunde mover pieza con mover plano.

## 1.3 Estirar, girar y medidas escribibles
**Leer:** `docs/EDITOR_PLANO.md` (Puntos de control).
**Hacer:** puntos de control según la forma de la pieza, giro con imán, medidas en vivo que se tocan para escribir, terreno rectangular o libre editable.
**Listo cuando:** estirar respeta mínimos y máximos, también con la pieza girada, y el lado opuesto queda quieto.

## 1.4 Proyectos y autoguardado
**Leer:** `docs/MODELO_DATOS.md` (Reglas).
**Hacer:** Dexie, lista de proyectos con miniatura, crear, renombrar, duplicar, eliminar con deshacer, autoguardado con retraso de 800 ms, exportar e importar `.json`.
**Listo cuando:** recargar no pierde nada, un archivo dañado avisa sin cerrar la app y dos pestañas con el mismo proyecto no se pisan en silencio.
