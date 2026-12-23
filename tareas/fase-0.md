# Fase 0: base

## 0.1 Proyecto y herramientas
**Leer:** `docs/ARQUITECTURA.md`.
**Hacer:** Vite + React + TypeScript estricto, Tailwind, lint, Vitest, Playwright, carpetas y comandos `dev`, `check`, `capturas`. `textos/es.ts`. Git iniciado y `.gitignore`.
**Listo cuando:** `npm run check` pasa y abre una página vacía sin errores.

## 0.2 Datos, validación e historial
**Leer:** `docs/MODELO_DATOS.md`.
**Hacer:** tipos, esquemas Zod, `migrar()` de la versión 1, almacén con acciones (agregar, cambiar, mover, quitar, duplicar, reordenar), historial con parches de Immer y agrupación de cambios continuos, generador de códigos.
**No hacer:** interfaz.
**Listo cuando:** hay pruebas de deshacer y rehacer cada acción, duplicar un sector con mesas, códigos sin repetir e importación de un JSON del prototipo.

## 0.3 Motor 3D con el aspecto aprobado
**Leer:** `docs/CALIDAD_3D.md`, `docs/CATALOGO.md` (solo Contrato), `referencia/MAPA.md` y los rangos que indica.
**Hacer:** pasar el prototipo a `src/motor` por partes: render, entorno, luces, cámaras, vistas y sincronización con el almacén. Pasar escenario, mesa y sillón a `src/catalogo` con el contrato nuevo, separando la silla de la mesa.
**No hacer:** rediseñar ni "mejorar" el aspecto.
**Listo cuando:** las 5 capturas igualan a `referencia/capturas/` sin contar la interfaz ni el coral de la selección y las etiquetas (ahora van en hueso y grafito, ver `docs/UI_ESTILO.md`), funcionan las 4 vistas y mover un objeto no reconstruye los demás.

## 0.4 Componentes de interfaz
**Leer:** `docs/UI_ESTILO.md`.
**Hacer:** variables de color oscuro (por defecto) y claro (opcional), y componentes base: lista agrupada, fila, segmentado, interruptor, medida, cantidad, hoja inferior, menú, aviso y botón. Página interna `/componentes` que los muestra.
**Listo cuando:** se ven bien en oscuro, en claro y a 768 px, y funcionan con teclado. Dos capturas bastan.
