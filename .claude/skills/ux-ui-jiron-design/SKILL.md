---
name: ux-ui-jiron-design
description: Criterios de diseño web y UX/UI de Ezequiel (basados en @jiron.design). Usar al diseñar, maquetar, programar frontend o auditar cualquier pantalla web o móvil, sobre todo en español.
---

# Diseño web y UX/UI (criterios @jiron.design)

Aplicá estas reglas siempre que diseñes, maquetes, programes frontend (Angular, HTML/CSS, etc.) o audites una interfaz. Sintetizan los patrones de los reels técnicos de Roberto Jirón (`@jiron.design`). En esta copia no están las imágenes de referencia; más abajo están descriptas. Para Vitral, los tokens de `src/estilos/tokens.css` ganan sobre los de este archivo.

## Flujo de aplicación
1. **Pantalla desde cero:** definí primero la jerarquía en 3 niveles (primario, secundario, terciario), aplicá la escala tipográfica corta y la paleta tonal `50–900`, y resolvé los estados de carga, vacío, error y casos borde antes de dar la pantalla por cerrada.
2. **Auditoría de una interfaz existente:** revisá cada bloque contra las reglas de abajo y cerrá con el **checklist de auditoría** del final.
3. **Al programar:** arrancá declarando los design tokens (ver «Tokens base») como variables CSS antes de escribir componentes. No uses valores sueltos en el CSS.

---

## 1. Jerarquía visual, carga cognitiva y layout
- **Ley de Hick:** reducí la elección inicial a lo esencial (3 opciones con 3 diferenciadores en vez de tablas largas; 3 atajos principales + *"Más"* en vez de grillas saturadas). Nada se borra: se mueve a su lugar.
- **Usuarios frecuentes:** si hay muchos atajos, permití personalizarlos (*"Tus atajos · Editar"*).
- **Minimalismo por tarea:** eliminá lo que no ayuda a la acción actual (en un login: solo correo y contraseña; sin banners, sin confirmar contraseña, sin código de referido).
- **Jerarquía en 3 niveles:** **Primario** (dato héroe + CTA principal), **Secundario** (título/identificador + calificación), **Terciario** (metadatos/fechas).
- **Proximidad:** `8 px` entre elementos relacionados vs. `24 px` entre secciones. Pegá cada dato contextual a lo que modifica (cancelación gratuita junto al precio; precio alineado con el botón de compra).
- **Agrupar sin bordes ni cajas:** preferí `0 bordes · 0 cajas`; agrupá con espacio en blanco, alineación y contraste tipográfico.
- **Sin urgencia falsa ni upsells prematuros:** nada de cuentas regresivas rojas artificiales ni extras que interrumpan la decisión principal.
- **Reconocer antes que recordar:** nunca obligues a memorizar qué significa un ícono ni cuál era el label de un campo.

## 2. Tipografía, legibilidad y alineación
- **Escala corta de 4 tamaños:** `32 / 20 / 16 / 13 px` (título/héroe, precio/subtítulo, cuerpo/controles, metadatos). Nada de 6–7 tamaños arbitrarios.
- **Máximo 2 pesos:** `Regular` (400) y `SemiBold` (600).
- **Mínimos:** `12 px` absoluto para etiquetas/metadatos; `14 px` para cuerpo y botones; `20 px` para títulos de card.
- **Recortar texto, nunca la fuente:** truncá a 2 líneas con `...` (`-webkit-line-clamp: 2`) en vez de achicar por debajo del mínimo.
- **Multilínea alineado a la izquierda:** no centrar bloques de varias líneas en cards o modales.
- **`font-variant-numeric: tabular-nums`:** obligatorio en precios dinámicos, marcadores y contadores en vivo.
- **Métricas con contexto:** número grande = etiqueta arriba + contexto debajo (promedio, período, referencia).

## 3. Color y contraste
- **Escala tonal `50–900` con roles:** `50` fondos suaves y contenedores de íconos; `500` acento, barras de progreso y botón primario; `900` texto principal y estado activo.
- **Fórmula segura:** base neutra + **1 solo color de acento** + color semántico solo cuando comunica un estado real.
- **Rojo solo para error, riesgo o acción destructiva.** Nunca para datos informativos.
- **Categorías sin ruido:** chips neutros (fondo gris claro) con un punto chico de color (`• Pagos`, `• Trabajo`), no pills saturadas.
- **Contraste:** apuntá a `≥ 5.8:1` en textos clave; descartá combinaciones como `3.7:1`. En modo oscuro, aclará los grises secundarios y fundí las imágenes con gradiente hacia el fondo.
- **Prueba en escala de grises:** si la jerarquía se sigue entendiendo sin color, está bien resuelta.

## 4. Botones, CTAs y estado
- **1 solo botón primario por pantalla o sección.** En navbars (*Ingresar* vs. *Registrarse*), el primario es para el usuario nuevo y *Ingresar* baja a `Ghost`.
- **4 variantes:** `Primary` (sólido, acento), `Secondary` (relleno gris neutro), `Ghost` (solo texto), `Destructive` (texto rojo, separado con un divisor o espacio, al final).
- **3 estados en acciones críticas o de pago:** (1) al hacer clic, deshabilitar al instante (evita envíos/cobros duplicados); (2) durante el proceso, spinner + texto (*"Procesando pago..."*); (3) al terminar, confirmación con check (*"Pago completado"*).
- **Microcopy específico:** el botón dice qué pasa (*"Guardar"*, *"Buscar vuelos"*, *"Pagar $2,748"*), nunca *"Aceptar"* o *"Continuar"* genérico. En altas: **Verbo + Producto + Valor** (*"Probá X gratis"*). Cero doble negación.

## 5. Formularios y controles
- **Inputs:** label fijo arriba y visible (nunca solo placeholder); placeholder solo para formato/ejemplo (*"5 dígitos"*); texto de ayuda debajo, siempre visible, con ícono `ⓘ` para datos difíciles; `focus` evidente (borde de acento + halo suave, label en color acento); `inputmode="numeric"` cuando solo pide números; marcar *(opcional)* en el label en vez de asteriscos.
- **Checkout/pagos:** **1 sola columna** (solo agrupar pares cortos como *Vencimiento* + *CVC*); total desglosado visible e idéntico al del botón; tarjeta formateada en bloques de 4 desde el primer dígito; validación `onBlur` (nunca rojo mientras escribe). En transferencias: saldo restante en vivo y comprobante compartible.
- **Selects:** label arriba, chevron que rota, menú con sombra suave, `hover` visible, `✓` en el seleccionado, navegación por teclado con foco visible.
- **Buscadores:** foco claro, botón `×` para limpiar, coincidencia en negrita, **debounce** (en Angular: `debounceTime(300)` + `distinctUntilChanged()`), búsqueda **insensible a acentos** (`normalize('NFD').replace(/\p{Diacritic}/gu, '')`).
- **Date pickers:** marcar hoy, deshabilitar pasado si corresponde, banda continua entre ida y vuelta, resumen arriba (*"Vie 13 nov · 2 noches · Dom 15 nov"*).

## 6. Navegación, íconos y ergonomía móvil
- **Íconos:** 1 librería, 1 estilo, trazo `1.5 px`, caja `20×20 px`. Versión rellena solo para el ítem activo. Íconos con texto salvo los universales (lupa). Sidebar de solo íconos únicamente como estado colapsado con botón para expandir.
- **Móvil:** acción primaria full-width en la zona del pulgar (abajo); acciones infrecuentes (*Cerrar*, *Compartir*) arriba; área táctil mínima **`44 px`**; respetar `safe-area-inset-bottom`.
- **Tab bar = solo destinos:** nunca un `+` de acción adentro; usá FAB o un botón en la pantalla.

## 7. Componentes, estados y datos
- **Cards:** alinear a la izquierda, agrupar por proximidad y recortar. La letra chica va al detalle; un dato héroe alineado con el CTA.
- **Modales de confirmación (7 reglas):** (1) sin íconos decorativos (`?`); (2) todo a la izquierda; (3) botones en fila, acción principal/destructiva a la derecha; (4) título **Verbo + Sustantivo** (*"¿Eliminar proyecto?"*, nunca *"¿Estás seguro?"*); (5) cuerpo con información nueva (la consecuencia concreta: *"Se eliminarán 24 pantallas y sus comentarios. No se puede deshacer."*); (6) botón que repite el verbo (*"Eliminar"*); (7) sin MAYÚSCULAS sostenidas y con botón `×`.
- **Carruseles:** sin avance automático, con *peek* de la siguiente card, dots y lo más relevante primero.
- **Carga:** **skeleton** (misma geometría + shimmer suave + carga por bloques) para contenido; **spinner** solo para acciones cortas de botón.
- **Empty states:** nunca solo *"Sin datos"*: (1) qué va a aparecer ahí, (2) **1 CTA principal**, (3) vista previa tenue etiquetada `Ejemplo`.
- **Gráficos y datos en vivo:** métricas de distinta naturaleza en pestañas; valor actual + variación con signo, flecha, color y rango; tooltip exacto; selector `1D / 1S / 1M / 1A`; línea base punteada. En vivo: estado actual, números tabulares y último evento.

## 8. Motion
- Nada de `linear`: usá `ease-out` para entradas y `ease-in` para salidas.
- Escaloná apariciones (~`90 ms` entre elementos) para guiar la lectura.
- Parallax solo si aporta profundidad sin marear. Respetá `prefers-reduced-motion`.

## 9. Localización y UX writing en español
- Diseñá con texto real en español (ocupa hasta ~30 % más que el inglés).
- No truncar labels de navegación: palabras cortas (*"Ajustes"*, *"Ingresar"*).
- Búsqueda y filtros sin tildes.
- Fechas: días de 2 letras (`Lu Ma Mi Ju Vi Sá Do`) y meses en minúscula (`15–18 nov`, no `Nov`).
- Sin Title Case: mayúscula solo en la primera palabra.
- Formularios hispanos: *Apellido paterno* + *Apellido materno (opcional)* cuando el dominio lo pida.
- Trato consistente: no mezclar tú/vos con usted, ni infinitivo con imperativo en botones vecinos. Para productos argentinos, por defecto voseo.
- Sin sesgo de género: *"¿Eliminar proyecto?"* en vez de *"¿Estás seguro?"*.

## 10. Consistencia y handoff
- Design tokens para radios, espaciados y colores; mismo nombre de componente en diseño y código.
- Archivos de diseño: `CONTEXTO` → `DISEÑO FINAL </>` → `PROCESO` → `OTROS`; nombres `Producto · Feature · versión + estado`.
- Antes de pasar a desarrollo, documentar: qué hace y adónde lleva cada interacción, todos los estados (carga, vacío, error, bordes) y el **porqué** de las decisiones clave.

---

## Tokens base (punto de partida en CSS)
Ajustá el acento al producto; el resto se mantiene.

```css
:root {
  /* Neutros */
  --gray-50:#f7f7f5; --gray-100:#efefec; --gray-200:#e4e4e0; --gray-400:#a3a3a0;
  --gray-600:#6b6b68; --gray-900:#141414;
  /* Un solo acento */
  --accent-50:#eef3ff; --accent-500:#2457e6; --accent-900:#0f2a73;
  /* Semánticos (solo para estado real) */
  --danger-600:#c81e1e; --success-600:#15803d; --warning-500:#e5a00d;
  /* Tipografía: 4 tamaños, 2 pesos */
  --fs-hero:32px; --fs-sub:20px; --fs-body:16px; --fs-meta:13px;
  --fw-regular:400; --fw-semibold:600;
  /* Espaciado por proximidad */
  --space-related:8px; --space-group:16px; --space-section:24px;
  /* Radios y táctil */
  --radius-sm:8px; --radius-md:12px; --radius-lg:20px; --tap-min:44px;
  /* Motion */
  --ease-out:cubic-bezier(.2,.8,.2,1); --ease-in:cubic-bezier(.4,0,1,1); --stagger:90ms;
}
```

## Lo que muestran las referencias visuales (`references/`)
- **`01-jerarquia-cards.png`** — Antes: card de hotel con 9 líneas iguales en lista (*"Check-in: 15 Nov"*, *"Calificación: 4.8"*), todo con el mismo peso y botón outline chico: se ve plano. Después: título grande con `★ 4.8 (312)` a la derecha en la misma línea; subtítulo gris *"Casa Lumen · Mazunte"*; metadatos en una línea con puntos medios (*"15–18 nov · 3 noches · 2 huéspedes"*); divisor fino; total héroe enorme (`$7,350` + *"MXN total"* chico en gris); debajo el desglose y *"✓ Cancelación gratuita"* en verde; botón sólido negro *"Reservar"* alineado abajo a la derecha con el precio.
- **`02-color-semantico.png`** — Antes: botones Filtrar/Ordenar/Agregar en verde, naranja y rojo; íconos de colores pastel y pills saturadas por categoría. Después: Filtrar y Ordenar outline neutro, solo *"+ Agregar"* en azul sólido; íconos grises sobre contenedor gris claro; chips grises con punto de color; la única nota roja es *"ⓘ Venció ayer"*, y esa tarea sube al primer lugar. Encabezado: fecha chica gris arriba, *"Hoy"* enorme + *"6 tareas"* gris al lado.
- **`03-jerarquia-botones.png`** — Antes: 4 botones azules sólidos iguales en grilla 2×2 («4 botones, 0 jerarquía»). Después (móvil, *"Tu reservación"*): resumen del vuelo en card gris (`MTY ✈ CUN`, fecha y pasajero en pares label/valor, total a la derecha); debajo, apilados full-width: *Pagar* (azul sólido), *Agregar equipaje* (gris), *Ver detalles de tarifa* (texto) y, tras un divisor, *Cancelar reservación* en texto rojo.
- **`04-anatomia-formularios.png`** — Antes: campos solo con placeholder (*"Apellido"*, *"Código postal"*), un CURP sin contexto y botón *"Continuar"*. Después: *"Paso 1 de 3 · Datos personales"* arriba en gris; label semibold arriba de cada campo; campo en foco con borde azul + halo y label azul; *Apellido paterno* + *Apellido materno (opcional)*; ayuda *"ⓘ Está en tu INE"* debajo del CURP; placeholder solo de formato (*"5 dígitos"*).
- **`05-modales-confirmacion.png`** — Antes: ícono `?` centrado, *"¿Estás seguro?"*, texto centrado y redundante, botones apilados *"SÍ"* rojo / *"CANCELAR"* en mayúsculas. Después: título *"¿Eliminar proyecto?"* a la izquierda con `×` a la derecha; divisores separan header, cuerpo y footer; cuerpo con la consecuencia concreta; botones en fila a la derecha: *Cancelar* outline + *Eliminar* rojo sólido.

Estética común de las referencias: fondos claros cálidos, cards blancas con radios generosos (~20 px) y sombra muy suave, tipografía sans geométrica con títulos muy grandes en negro y secundarios en gris medio, mucho espacio en blanco, divisores de 1 px en gris claro en vez de cajas.

---

## Checklist de auditoría (antes de dar por buena una pantalla)
1. ¿Pasa la prueba en escala de grises sin perder jerarquía?
2. ¿Hay **1 solo botón primario** por pantalla/sección y contraste `≥ 5.8:1` en textos clave?
3. ¿Todos los textos respetan `≥ 12 px` (etiquetas) y `≥ 14 px` (cuerpo/botones), con multilínea a la izquierda?
4. ¿El espaciado agrupa por proximidad sin abusar de bordes ni cajas?
5. ¿Los botones críticos bloquean el doble clic y muestran procesando + confirmación?
6. ¿Los formularios tienen labels fijos arriba, 1 columna y validación `onBlur`?
7. ¿Los objetivos táctiles miden al menos `44 px` y respetan `safe area`?
8. ¿Los modales usan título *Verbo + Sustantivo* y botones que repiten el verbo?
9. ¿Hay skeleton/carga, empty state accionable y manejo de error?
10. ¿El español está limpio (sin Title Case, meses en minúscula, sin mezcla de trato ni truncamientos)?
