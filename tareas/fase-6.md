# Fase 6: nube e IA

Antes de empezar, el dueño crea las cuentas de los servicios y pone las claves en `.env`. Nunca pidas claves en el chat ni las subás a Git.

## 6.1 Cuentas y nube
**Leer:** `docs/MODELO_DATOS.md`.
**Hacer:** Supabase con inicio de sesión, proyectos por usuario con permisos por fila, sincronización y subida de los proyectos locales. La app sigue funcionando sin conexión.
**Listo cuando:** un usuario no puede leer proyectos de otro (con prueba) y un conflicto entre dos equipos guarda ambas copias.

## 6.2 Compartir
**Hacer:** enlace de solo lectura que se puede revocar, con vista 3D, caminar y sentarse. Los precios se ocultan salvo que el dueño los active.
**Listo cuando:** revocar el enlace corta el acceso y el visitante no descarga datos ocultos.

## 6.3 Dibujo a plano
**Hacer:** subir foto → función de servidor con un modelo de visión → JSON validado con Zod → propuesta sobre la imagen → la persona confirma una medida real → objetos normales editables.
**Reglas:** la clave vive solo en el servidor; límite de tamaño y de usos por usuario; se marca lo que el modelo no reconoció con seguridad; nunca reemplaza el diseño actual sin confirmar.
**Listo cuando:** con 5 dibujos de prueba, la propuesta se puede corregir a mano y ninguna respuesta mala rompe la app.
