# Plan

Una etapa por vez. Cada una termina con algo que se puede usar y probar. Marcá los criterios al cumplirlos.

## 0. Base
- [x] La app arranca, y pasan los tests de `src/app/dominio/`.
- [x] `tokens.css` importado en `src/styles.css`. Fuentes Gabarito 600 y Figtree 400/600 con `@fontsource`, sin pedirlas a Google.
- [x] `<html lang="es-AR">` y locale `es-AR` registrado para números y fechas.
- [x] Barra inferior con tres rutas: Este año, Objetivos, Años. En pantallas anchas pasa a ser lateral.

## 1. Entrar
- [x] Migración aplicada en Supabase.
- [ ] Ingreso con mail y contraseña, sesión persistente y guard en las rutas.
- [x] Estados de cargando y error con mensajes claros en español.
- [x] Cerrar sesión.

Mail y contraseña, no link mágico: en iPhone el link abre el navegador y la sesión no queda en la app instalada.

## 2. Objetivos
- [x] Alta en dos pasos con los cuatro tipos y las letras SMART.
- [x] Lista por categoría, edición y borrado con confirmación que diga cuántos avances se pierden.
- [x] El quinto objetivo de una categoría se evita en la interfaz, y el error `LIMITE_CATEGORIA` de la base muestra un mensaje entendible.
- [x] Estado vacío que invite a crear el primero.

## 3. Vitral y avances
- [x] Componente `vitral` que dibuja con `construirVitral()`. Se reutiliza en inicio, celebración, cierre y años.
- [x] Hoja para anotar avances con el control correcto para cada tipo.
- [x] El vidrio nuevo se enciende con transición. Aviso con "Deshacer".
- [x] El botón se deshabilita mientras guarda: un doble toque no duplica el avance.
- [x] Si falla la red, la hoja queda abierta con lo cargado.

## 4. Sonido y celebración
- [x] Servicio de audio según `docs/diseno.md`, con botón para silenciar que se recuerda en el dispositivo.
- [x] Celebración a pantalla completa, una sola vez por cumplimiento.
- [x] Vibración corta donde el navegador la soporte.
- [ ] Probado en un celular real, con el modo silencio activado y desactivado.

## 5. En el celular
- [ ] PWA instalable con ícono propio, en Android y iPhone.
- [ ] Deploy con HTTPS. Las dos cuentas creadas y, después, registros nuevos deshabilitados en Supabase.
- [ ] Probado con dos cuentas: ninguna ve datos de la otra.

**Hasta acá, la primera versión.** Si no llega para el 1 de enero, no se pierde nada: los objetivos se pueden cargar después con sus fechas y anotar avances anteriores.

## 6. Detalle
- [ ] Panel de vidrios, ritmo esperado e historial con notas. Editar y borrar avances.
- [ ] Hasta la mitad se muestra lo hecho; pasada la mitad, lo que falta.

## 7. Cierre y años
- [ ] Recorrido de cierre que se puede retomar.
- [ ] Galería de años y vista de un año cerrado.
- [ ] Exportar un año a JSON, como respaldo.

## 8. Compartir
- [ ] Definir antes: ¿el otro ve solo el progreso o también notas y "por qué"? Diseñar permisos y tests de RLS antes que la pantalla.
