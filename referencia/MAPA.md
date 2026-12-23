# Mapa del prototipo aprobado

Es la referencia de **calidad y comportamiento**, no de estilo de código: está escrito muy compacto. Al pasarlo, usá TypeScript con nombres claros y archivos pequeños. Su interfaz se reemplaza por la de `docs/UI_ESTILO.md`.

Para verlo: `npx vite referencia` (necesita internet para cargar Three.js). Leé solo el rango que ocupés.

## `piezas.js`
| Líneas | Contenido | Va a |
|---|---|---|
| 8-23 | Telas, colores de luces y materiales | `catalogo/kit` |
| 25-42 | Tubos y estructura metálica | `catalogo/kit` |
| 44-72 | Pantalla LED y haz de luz (shaders) | `catalogo/kit` |
| 74-122 | Cabeza móvil, persona, cabina DJ y parlantes | `catalogo/partes` |
| 124-177 | Escenario completo | `catalogo/escenarios` |
| 178-197 | Botella, copa, balde y silla | `catalogo/asientos`, `catalogo/partes` |
| 199-245 | Letrero, posición de sillas y mesa | `catalogo/mesas` |
| 247-262 | Medidas editables y huella de cada pieza | contrato del catálogo |

## `index.html`
| Líneas | Contenido | Va a |
|---|---|---|
| 115-124 | Estado y guardado | ya resuelto en la tarea 0.2 |
| 126-133 | Render, tono y brillo | `motor/render` |
| 135-179 | Cielo, piso, zacate, palmeras y guirnaldas | `motor/entorno` |
| 181-187 | Luces | `motor/luces` |
| 189-223 | Objetos, huellas, choques y cotas | `motor/objetos`, `dominio/calculos` |
| 225-250 | Panel anterior y datos | no se usa |
| 252-272 | Cámaras y paso de 2D a 3D | `motor/camaras` |
| 274-294 | Selección, arrastre y caminar | `motor/controles` |
| 296-319 | Cuadro a cuadro: mezcla de noche, día y plano | `motor/bucle` |

## Capturas
`plano`, `3d-noche`, `3d-dia`, `caminar` y `desde-la-silla` en `capturas/`.
