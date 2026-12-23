# Estado

Una tarea por sesión, en orden. Al terminar: `[x]`, una línea en Notas y commit.
Peso: **L** liviana, **M** media, **P** pesada (conviene empezar con contexto limpio y plan previo).

## Fase 0: base → `fase-0.md`
- [x] 0.1 Proyecto y herramientas (L)
- [x] 0.2 Datos, validación e historial (M)
- [x] 0.3 Motor 3D con el aspecto aprobado (P)
- [x] 0.4 Componentes de interfaz estilo iPhone (M)

## Fase 1: editor → `fase-1.md`
- [x] 1.1 Pantalla principal y panel automático (M)
- [x] 1.2 Selección, arrastre, imanes y guías (P)
- [x] 1.3 Estirar, girar y medidas escribibles (P)
- [x] 1.4 Proyectos y autoguardado (M)

## Fase 2: sectores → `fase-2.md`
- [x] 2.1 Sectores de cualquier forma (P)
- [x] 2.2 Llenado automático de mesas (M)
- [ ] 2.3 Aforo, avisos y resumen (M)

## Fase 3: catálogo → `fase-3.md`
- [ ] 3.1 Mesas (M)
- [ ] 3.2 Sillas (M)
- [ ] 3.3 Escenarios (P)
- [ ] 3.4 Servicios y ambiente (M)
- [ ] 3.5 Mis piezas, plantillas y asistente (M)

## Fase 4: butacas y estadio → `fase-4.md`
- [ ] 4.1 Generador de butacas (P)
- [ ] 4.2 Teatro y cine (M)
- [ ] 4.3 Graderías y estadio (P)
- [ ] 4.4 Visibilidad por puesto (M)

## Fase 5: presentar → `fase-5.md`
- [ ] 5.1 Imágenes y PDF (M)
- [ ] 5.2 Versiones, capas y herramientas (M)
- [ ] 5.3 Celular simple, rendimiento y accesibilidad (M)

## Fase 6: nube e IA → `fase-6.md`
- [ ] 6.1 Cuentas y nube (M)
- [ ] 6.2 Compartir (L)
- [ ] 6.3 Dibujo a plano (P)

## Notas
_(una línea por tarea: qué quedó distinto a lo planeado y qué debe saber la siguiente)_
- **0.1** Solo se instaló lo que usa la base; `three@0.170.0`, Zustand, Immer, Zod, Dexie, Radix y demás se instalan en la tarea que los use. El nombre de la app sale de `nombreApp` en `src/textos/es.ts` (también el título de la página). El lint impide React en `motor` y `dominio`, three en `dominio` y archivos de más de 300 líneas. `npm run capturas` corre `pruebas/capturas/*.spec.ts` en el puerto 5199 y guarda en `capturas/` (fuera de Git); por ahora solo toma la página inicial, las 5 vistas llegan en 0.3. Los colores completos van en `src/estilos.css` en 0.4.
- **0.2** `crearAlmacen(documento)` en `src/estado/almacen.ts` es un almacén de Zustand sin React: el motor usa `subscribe` y compara `documento.objetos` por id (lo que no cambió conserva la misma referencia). Para un deslizador, pasar `{ grupo: 'clave' }` en cada cambio y llamar a `cerrarGrupo()` al soltar. Posición y giro solo cambian con `mover` (relativos al padre), que marca `fijada` en piezas dentro de un sector. Archivos: `leerDocumento(texto)`. El prototipo se importa como `escenario.dj` (ancho, fondo, alto, torre; estilo luces) y `mesa.redonda` (diametro, alto; estilo tela; opción cordon; asientos `asiento.sillon`): 0.3 debe usar esos nombres. Pendiente para después: mínimos y máximos (van en el catálogo), respetar `bloqueado` (1.2), cambiar de Tipo y "Renumerar".
- **0.3** `crearMotor(contenedor, almacen)` en `src/motor/motor.ts`: `irA(vista)`, `seleccionar(id)`, `fijarMargenes({ izquierda, derecha, abajo })` para centrar la escena en lo que deja libre el panel (1.1 debe usarlo), `otraSilla()`, `caminarHacia()` y `liberar()`. Comparado cuadro a cuadro con el prototipo: menos de 0,02 % de píxeles distintos en 3D. Las medidas del plano son una capa SVG + HTML (`cotas.ts` calcula, `capa.ts` dibuja). `src/ui/Editor.tsx` es provisional (0.4 y 1.1 lo reemplazan) y abre `src/estado/ejemplo.ts` hasta que haya proyectos. En desarrollo, `?quieto` detiene el bucle y `window.prueba` da el motor y el almacén. Pendiente: seleccionar y arrastrar (1.2); los sectores todavía no se dibujan (2.1); cada mesa suma unas 20 llamadas de dibujo, así que antes de llenar sectores (2.2) hay que repetir mesas iguales por instancias.
- **0.4** Componentes en `src/ui/base/`, sobre `radix-ui`, con iconos de `lucide-react`; muestra en `/componentes` (solo con `npm run dev`, no se publica). `Medida` y `Cantidad` reciben `alCambiar` y `alTerminar`: conectar `alCambiar` con `{ grupo }` y `alTerminar` con `cerrarGrupo()`. Aceptan coma o punto (`src/dominio/numeros.ts`), limitan al mínimo y máximo y lo explican. Hojas: `HojaFija` es el panel de tablet con tres alturas (dentro de un contenedor `relative`) y `HojaInferior` es la que tapa y se cierra al arrastrar. Avisos: poner `<Avisos />` una vez y llamar a `mostrarAviso(texto, alDeshacer?)`. Para 1.1: Agregar, Editar y Resumen son pestañas, así que usar `Tabs` de Radix con el aspecto de `Segmentado` (que es un grupo de opciones); reemplazar los botones de `Editor.tsx`; falta dónde elegir el tema en la app (`src/ui/tema.ts` ya lo guarda). En Windows, dos archivos no pueden diferir solo en mayúsculas.
- **1.1** Pantalla en `src/ui/Editor.tsx` (guarda selección, vista, pestaña y altura de la hoja; 1.2 puede mover la selección a un almacén de sesión y hacerla múltiple). `src/ui/paneles/EditarPieza.tsx` se arma con `medidas`, `estilos`, `opciones` y `asientoBase` del catálogo; los nombres visibles van en `textos.campos` de `es.ts` y una prueba avisa si falta alguno. `muestras` en la definición da los colores de cada estilo. Sin 1.2 todavía, las piezas se eligen desde la lista de Editar. Agregar ya funciona tocando: `src/estado/colocar.ts` busca espacio libre; arrastrar al plano es de 1.2. `avisarCambio(almacen, texto)` muestra Deshacer y se quita si hay otro cambio. El tema se elige en el menú ⋯. Atajos: solo deshacer y rehacer (`useAtajos.ts`). No se muestran porque aún no hacen nada: Bloqueada (1.2), piso y tipo de lugar (3.5), reglas (2.3); Tipo es solo lectura mientras haya una pieza por familia (3.1). Con la lista de Editar muy larga (cientos de mesas) habrá que agrupar por sector (2.2).
- **1.2** `abrirEvento()` (`src/estado/evento.ts`) da `almacen`, `sesion` (selección, imán y modo varios, sin historial) y `comandos` (mover, girar, duplicar, eliminar, bloquear, alinear, distribuir): teclado, menú y panel usan los mismos. En el motor, `edicion.ts` decide de quién es cada gesto (piezas o cámara; con un segundo dedo le pasa el gesto a la cámara), `arrastre.ts` calcula dónde queda cada pieza, `seguidor.ts` la mueve y trae piezas del catálogo, `marcas.ts` junta todo lo que se dibuja encima. Se mueve la escena y solo al soltar se llama a `mover`: 1.3 puede usar el mismo esquema para estirar y girar, y agregar sus figuras en `capa.ts`. En las pruebas de navegador, dibujar sin tarjeta gráfica deja segundos en cola: la ayuda `cuadro` de `edicion.spec.ts` espera a que termine. Los cálculos están en `src/dominio/imanes.ts`, `problemas.ts` y `alinear.ts`. La alineación gana a la cuadrícula a menos de 8 px; Alt apaga las dos. Tocar un espacio vacío suelta la selección; en tablet, un dedo ahí también mueve el plano. Pendiente: tocar una mesa dentro de un sector debe elegir el sector (2.1); agrupar y propiedades en común al elegir varias (sin tarea asignada); elegir puesto tocándolo; etiquetas que se tapan entre mesas cercanas con el plano alejado (2.2).
- **Pedido del dueño (23/12/2026):** armar secciones de cualquier forma y tipo, como en `referencia/secciones/plano-por-secciones.webp`. Quedó en `docs/EDITOR_PLANO.md` (Secciones que tiene que poder armar), en el modelo (borde, elevación, numeración seguida) y en las tareas 2.1 y 4.1. Los campos nuevos todavía no están en `esquemas.ts`.
- **1.3** `agarres.ts` dice qué puntos de control tiene cada cosa (salen de `ancho`, `fondo` o `diametro` del catálogo), `ajuste.ts` estira y gira sin tocar el documento y guarda al soltar, `apuntado.ts` decide qué hay bajo el puntero. Cálculos en `src/dominio/estirar.ts` y `contorno.ts` (esquinas, cruces, largo de lados): 2.1 debe usarlos para los sectores; le falta círculo como contorno y arco. Medidas escribibles: una `Cota` con `editar` se puede tocar; `src/estado/medidas.ts` la aplica y `src/ui/MedidaEnPlano.tsx` es el campo. El terreno se ajusta con un modo de la sesión (`terreno`, `vertice`) para no moverlo sin querer. La posición en el panel se mide desde el centro del terreno, que ya puede no ser el origen. Pendiente: al estirar no hay alineación con vecinos (solo cuadrícula); girar y estirar varias a la vez; las guirnaldas y palmeras siguen la caja del terreno, no su forma libre.
- **2.1** Las formas están en `src/dominio/forma.ts`, los bordes y sus entradas en `borde.ts`; `src/estado/secciones.ts` crea secciones, mete y saca mesas y reemplaza a `colocar.ts`. `cambiarForma` y `cambiarPadre` no mueven en el terreno lo que hay adentro. `sesion.dentro` es la sección a la que se entró (doble clic o doble toque; Esc sale). En el motor: `secciones.ts` dibuja, `ajusteSeccion.ts` estira, `cotasSeccion.ts` mide, `soltar.ts` guarda el arrastre; `objetos.moviles()` da piezas y secciones por igual. Para 2.2: `contenido` de mesas ya se guarda con valores base, pero todavía no llena nada; al cambiar de tipo se reinicia. Para 4.1: Butacas solo marca el espacio. Pendiente: al caminar se atraviesan cintas, vallas y tarimas; el modelo admite secciones dentro de secciones pero la interfaz no; las tarimas no tienen gradas ni rampa; con una sección elegida, sus medidas pueden tapar las de una pieza muy cercana. `npm run capturas` no corre con `npm run dev` abierto: Vite permite un solo servidor por proyecto.
- **1.4** `src/estado/proyectos.ts` es lo único que toca Dexie: `proyectos` (ficha: nombre, `revision`, miniatura) y `documentos` van aparte para que la lista no lea todo. `guardado.ts` guarda 800 ms después del último cambio; si la revisión guardada no es la suya no escribe y pregunta. Una pestaña sin cambios se pone al día sola (y pierde su historial de deshacer). `rescate.ts` deja una copia en localStorage al cerrar la página, porque ahí no hay tiempo para IndexedDB; se recupera al abrir. La dirección `#/proyecto/<id>` dice qué está abierto; `src/ui/Proyecto.tsx` lo lee y `useGuardado.ts` conecta todo con el editor. Importar siempre crea un proyecto nuevo. Lo eliminado se marca y se borra de verdad a los 7 días. En las pruebas, `abrir()` entra por el ejemplo. Pendiente: las imágenes de fondo (`archivoId`) necesitan su propia tabla y no van en el `.json`; el asistente de creación es de 3.5; no hay papelera a la vista para recuperar después del aviso.
- **2.2** `src/dominio/calculos/llenado.ts` calcula los lugares (puro, desde la sección) y `src/estado/llenado.ts` pone, mueve y quita las mesas: `rellenar` corre dentro de la misma acción del almacén al cambiar forma, contenido o posición, así que es un solo paso. Solo llena si `contenido.automatico`; una sección nueva empieza vacía con el botón «Llenar con mesas». Mover o cambiar una mesa a mano la marca `fijada`; las bloqueadas y ocultas tampoco se tocan. La cantidad cuenta también las puestas a mano; tope de 300 por sección. Al quitar mesas del final, el llenado devuelve sus números para que un deslizador no los gaste; un número que borró la persona no se reutiliza. En el motor, `lotes.ts` dibuja juntas las partes iguales (200 mesas: 145 llamadas) y de los letreros con número solo se ven los 16 más cercanos. Para 2.3: `mesasDe(doc, id)` da automáticas y fijas; `buscarProblemas` compara todo con todo y corre en cada cambio: medirlo con 200 mesas. Pendiente: probar la fluidez con tarjeta gráfica real; el llenado no mira si la sección se sale del terreno (solo se avisa).
