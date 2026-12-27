---
name: ux-ergonomia
description: Reglas de ergonomía y UX para diseñar o revisar pantallas, formularios y listados en celular y en compu (web, PWA, Ionic o desktop). Usar antes de armar o modificar cualquier pantalla, formulario, listado, diálogo o botón de acción, al adaptar una UI de mobile a desktop o al revés, y al revisar una interfaz. Cubre la jerarquía de acciones, la pantalla sin huecos, los elementos cortados, los estados de carga, éxito y error, la zona del pulgar y el teclado en mobile, y el mouse, el teclado y el uso del ancho en desktop.
---

# UX: ergonomía en celular y en compu

Reglas de uso, no de estética. Complementan otras skills, no las repiten:
- Semántica, foco, formularios a nivel código, animación e `Intl` → `web-design-guidelines` (Vercel).
- Dirección visual (paleta, tipografía, evitar el look genérico) → `frontend-design`.
- Contraste WCAG y textos de la interfaz → `design:accessibility-review` y `design:ux-copy`.

Si el proyecto tiene sus propias reglas de diseño (tokens, mockup, `CLAUDE.md`), esas ganan.

## 1. Para todo dispositivo

1. **Una sola acción principal por pantalla,** que pesa más (tamaño, color) que las
   secundarias (cancelar, volver).
2. **Sin huecos.** El espacio se usa con contenido útil. Si sobra, se agrandan el dato y la
   acción principal; un número chico flotando en una pantalla vacía es mala distribución.
3. **Nada cortado ni descentrado:** ni texto, ni imágenes, ni tarjetas. Si no entra, primero
   se achican un poco íconos y letra, y recién después se agrega scroll.
4. **El mismo ícono y la misma palabra para la misma acción** en toda la app. El botón
   "Guardar" produce el aviso "Guardado".
5. **Doble confirmación solo en lo riesgoso o irreversible** (borrar, aprobar, pagar). En lo
   frecuente y de bajo riesgo no se pide; si se puede revertir, mejor un "Deshacer" de unos
   segundos.
6. **Nunca `alert()`, `confirm()` ni `prompt()` nativos.** Errores, avisos y confirmaciones
   con componentes propios (toast, hoja, diálogo) y `aria-live` o `role="alert"`.
7. **Confirmar el éxito.** Cuando una acción termina, mostrar un estado de éxito claro, no
   cerrar la pantalla en silencio.
8. **Estados intermedios visibles:** cargando, pendiente, procesando, sin conexión. Toda
   pantalla tiene sus estados de cargando, vacío (con una acción para salir de ahí) y error
   (qué pasó y cómo seguir).
9. **Formularios:** orden de arriba hacia abajo (campos de texto, adjuntos, acción), error
   al lado del campo y, *opcional*, avisar mientras se escribe si ya existe algo igual.
10. **La misma funcionalidad en los dos tamaños.** Desktop puede mostrar más a la vez, pero
    mobile no esconde funciones: las reorganiza (menú, hoja, pantalla aparte).

## 2. Celular (táctil, pantalla chica)

11. **La acción principal va abajo, cerca del pulgar,** fija, ancha y grande. Nunca arriba
    ni en el medio.
12. **Target mínimo de 44 × 44 px** en todo lo tocable, incluidos íconos e inputs chicos. Si
    se ve más chico, se agranda el área tocable con padding o un `::after`.
13. **Un botón fijo no genera scroll ni tapa contenido:** el contenido deja abajo un espacio
    igual a la altura del botón más `env(safe-area-inset-bottom)`.
14. **Que el teclado no tape nada:** sin espacios vacíos que el teclado después cubra, el
    campo enfocado siempre visible (`scrollIntoView`, `scroll-padding-bottom`) e inputs a
    16 px de fuente para que iOS no haga zoom.
15. **Listados sin elementos cortados a la mitad.** Cada elemento entero: de a uno, de a dos
    o de a n. En tarjetas grandes, scroll con *snap* (`scroll-snap-type`).
16. **Hojas desde abajo (bottom sheets) en vez de diálogos centrados,** y navegación
    principal en una barra inferior de 3 a 5 destinos.
17. **Todo gesto tiene una alternativa visible** (deslizar para borrar → también un botón).
    No depender del hover: en táctil no existe.

## 3. Compu (mouse, teclado, pantalla ancha)

18. **Usar el ancho:** barra lateral en vez de barra inferior, dos columnas (lista + detalle)
    o paneles, en lugar de estirar la vista de celular. El texto corrido no pasa de unos
    70–80 caracteres por línea (`max-width` en el contenido).
19. **La acción principal no va fija abajo:** va donde termina el recorrido de la vista
    (al final del formulario, alineada a la derecha, o arriba a la derecha en una
    pantalla de listado), sin perderse en una pantalla grande.
20. **Todo se puede usar con teclado:** orden de tabulación lógico, `Enter` envía un
    formulario, `Esc` cierra diálogos y menús, flechas en listas y menús. En apps de uso
    diario, atajos para las acciones frecuentes, visibles en tooltips o en un menú.
21. **Estados de hover y cursor:** todo lo clickeable cambia al pasar el mouse
    (`cursor: pointer`, fondo o borde). Los botones de solo ícono muestran un tooltip con
    su nombre.
22. **Diálogos centrados con ancho máximo,** que se cierran con `Esc` y con clic afuera
    (salvo si hay datos sin guardar), y devuelven el foco al elemento que los abrió.
23. **Densidad acorde al puntero:** el mouse permite controles más compactos (mínimo 24 px),
    pero sin amontonar. Las tablas son válidas para datos comparables; en mobile pasan a
    tarjetas.
24. **La vista sobrevive al redimensionar:** se prueba en los cortes intermedios
    (~768 px y ~1024 px), no solo en el celular y en el monitor grande.

## Cómo aplicarla

- **Al diseñar una pantalla:** antes del código, decidir para cada tamaño cuál es la acción
  principal y dónde va (reglas 1, 11 y 19), cómo cambia el layout entre celular y compu (10,
  16 y 18) y cuáles son los estados de cargando, vacío, error y éxito (7 y 8).
- **Mobile-first:** diseñar primero para celular y agregar el ancho en desktop con
  `@media (min-width: …)`, en vez de achicar una pantalla de compu.
- **Al revisar una pantalla:** recorrer las reglas que aplican al dispositivo y reportar
  solo las que fallan, con `archivo:línea` y el arreglo propuesto.
