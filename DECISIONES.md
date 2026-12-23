# Decisiones

Si algo está "por confirmar", usá el valor por defecto y seguí. No te detengás a preguntar.

## Tomadas
- Solo el diseñador en esta etapa. Venta de entradas: parte 2.
- Panel de configuración a la izquierda y plano a la derecha.
- Interfaz de estilo iPhone (`docs/UI_ESTILO.md`).
- Color principal grafito, con hueso como acento. Tema oscuro por defecto; el claro es opcional.
- La referencia visual es el prototipo aprobado (`referencia/capturas/`). El aspecto del plano se conserva; los paneles que salen en esas capturas no son referencia de interfaz.
- Editor completo solo para computadora y tablet. En celular: ver, recorrer y cambios simples.
- El plano 2D es la misma escena 3D vista desde arriba. No se usa Konva ni otro motor 2D: el prototipo demostró que así 2D y 3D nunca se contradicen y el paso entre ambos es fluido.
- Three.js directo, sin React Three Fiber: el código del prototipo se reutiliza casi igual.
- Primero se guarda en el navegador; cuentas y nube llegan en la fase 6.
- Primer tipo de lugar: lote y discoteca con mesas VIP. Luego teatro, cine y estadio.
- Las secciones son de cualquier forma y combinan tipos (mesas, de pie, butacas) en un mismo evento. Ejemplo del dueño: `referencia/secciones/plano-por-secciones.webp`. Todo se puede ajustar después de creado, también el terreno.

## Por confirmar con el dueño
| Tema | Por defecto |
|---|---|
| Nombre de la app | "Diseñador de eventos", provisional. Se define en un solo lugar del código: `nombreApp` en `src/textos/es.ts` |
| Idiomas | Español, con textos en un solo archivo para traducir después |
| Moneda para precios estimados | Colones, configurable a dólares |
| Proveedor de nube | Supabase |
