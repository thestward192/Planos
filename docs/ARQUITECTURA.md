# Arquitectura

## Tecnología
| Uso | Elección | Motivo |
|---|---|---|
| Lenguaje | TypeScript estricto | Evita errores en medidas y datos |
| App | Vite + React | Rápido y simple; no hace falta servidor al inicio |
| 3D y plano | `three` fijo en `0.170.0` | Es la versión con la que se aprobó el aspecto |
| Estado | Zustand + Immer | Poco código; los parches de Immer sirven para deshacer |
| Validación | Zod | Archivos guardados e importados seguros |
| Guardado local | Dexie (IndexedDB) | Varios proyectos con imágenes |
| Interfaz | Tailwind + Radix | Componentes accesibles con estilo propio |
| Iconos | lucide-react | Línea fina, uso libre |
| PDF | pdf-lib | Se genera en el navegador |
| Pruebas | Vitest y Playwright | Cálculos y capturas |
| Nube (fase 6) | Supabase | Cuentas, archivos y permisos |

Instalá la versión estable actual de todo menos `three`. No subás `three` sin comparar capturas antes y después.

## Carpetas
```
src/
  dominio/      tipos, esquemas, cálculos y generadores. Funciones puras, sin three ni React
  catalogo/     una carpeta por familia, un archivo por pieza; indice.ts las registra
  motor/        escena, luces, cámaras, controles, selección. Three.js, sin React
  estado/       almacén, historial, guardado
  ui/           base/ (botón, lista, deslizador...) y paneles/
  textos/es.ts  todos los textos visibles
```

## Cómo se comunican
```
UI ──acción──▶ almacén (documento) ──cambios──▶ motor (actualiza la escena)
 ▲                    ▲                              │
 └────── lee ─────────┴──── acción al arrastrar ─────┘
```
- El motor compara el documento anterior y el nuevo por `id`, y rehace solo lo que cambió. Mover cambia la posición; cambiar una medida reconstruye esa pieza.
- Mientras se arrastra, el motor mueve el objeto directamente. Al soltar se hace **una** acción, o sea un paso de deshacer.
- React no se actualiza en cada cuadro.

## Rendimiento
Metas: 60 cuadros por segundo en una laptop común, 30 en un celular medio, y menos de 200 llamadas de dibujo en un evento normal.
- Mesas y sillas iguales: `InstancedMesh`. La geometría se guarda por tipo y medidas y se comparte.
- Butacas de estadio: instancias por sector, con tres niveles de detalle (cerca, media distancia, bloque simple).
- Sombras: `autoUpdate=false`; se recalculan solo cuando algo cambia.
- Un grupo fijo de luces reales. Lo demás son materiales que brillan. Agregar piezas **no** agrega luces.
- Resolución máxima 1,75; baja sola si el equipo va lento.
- Generación de más de 5.000 puestos: en un Web Worker.
- Liberar geometrías, materiales y texturas propias al quitar una pieza.
- El motor 3D se carga aparte para que la interfaz aparezca primero.

## Calidad del código
`npm run check` pasa antes de cada commit. Se prueban los cálculos, los generadores y el historial; la interfaz se comprueba con capturas.
