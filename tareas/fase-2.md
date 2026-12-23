# Fase 2: sectores

## 2.1 Sectores de cualquier forma
**Leer:** `docs/MODELO_DATOS.md`, `docs/EDITOR_PLANO.md` (Puntos de control y Sectores). Ver `referencia/secciones/plano-por-secciones.webp`.
**Hacer:** sector rectangular, circular, en arco y libre; dibujarlo en el plano; editar vértices; jerarquía con mesas; entrar y salir; color y nombre visible; en 3D, piso teñido suave y borde fino. Tipo de sección (mesas, de pie, butacas), altura del piso y borde físico con entradas: cinta con postes, cordón, valla o baranda; una zona de pie nueva sale con cinta.
**Listo cuando:** girar un sector con 10 mesas lleva todo, y sacar o meter una mesa conserva su lugar en el terreno. Se puede armar la parte de mesas y zonas de pie del plano de referencia, y cambiarla después de creada.

## 2.2 Llenado automático de mesas
**Leer:** `docs/CALCULOS.md` (Reglas y Mesas), `docs/EDITOR_PLANO.md` (Sectores).
**Hacer:** generador puro con cuadrícula, intercalado y curva; cantidad exacta o máxima; separación y margen; orientación al escenario; vista previa en vivo; respeto de `fijada`.
**Listo cuando:** pasan los casos de prueba del documento, funciona en formas libres y pedir más mesas de las que caben explica cuántas entraron.

## 2.3 Aforo, avisos y resumen
**Leer:** `docs/CALCULOS.md`.
**Hacer:** aforo sentado y de pie, avisos con enlace al objeto, pestaña Resumen, lista de materiales, precio por sector e ingreso estimado, y nota de que es una guía.
**Listo cuando:** los totales cambian en vivo sin trabar con 200 mesas y las pruebas cubren zonas de pie con piezas encima.
