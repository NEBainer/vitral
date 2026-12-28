# Diseño

## Idea
El vitral es lo único llamativo. Todo lo demás es blanco, tinta y un azul para las acciones. El color de categoría aparece solo en los vidrios, en rombos chicos y en barras.

## Pantallas

| Captura | Ruta | Acción principal |
|---|---|---|
| `01-este-ano.png` | `/` | Anotar avance |
| `02-anotar-avance.png` | hoja sobre `/` | Guardar avance |
| `03-aviso.png` | `/` después de guardar | Deshacer (en el aviso) |
| `04-cumplido.png` | capa sobre `/` | Ver mi año |
| `05-detalle.png` | `/objetivos/:id` | Anotar avance |
| `06-nuevo-paso-1.png` | `/objetivos/nuevo` | Definir la meta |
| `07-nuevo-paso-2.png` | `/objetivos/nuevo` | Crear objetivo |
| `08-cierre.png` | `/cierre/:anio` | Guardar y seguir |
| `09-anios.png` | `/anios` | — |
| sin mockup | `/anios/:anio` | Cerrar 2027 (desde diciembre) |
| `10-cantidades.png` | referencia | El vitral con 5, 8 y 13 objetivos |

Sin mockup: `/ingresar` y `/objetivos` (lista por categoría). Se arman con los mismos componentes.

## Componentes
- **Vitral:** SVG con `VIEWBOX`. Vidrios con borde `--plomo` de 2.5, luego los plomos, luego el círculo central (radio 25, borde 5). `role="img"` con un `aria-label` como "35 de 74 vidrios encendidos". El centro pasa a `--centro-completo` con el año completo.
- **Fila de categoría:** rombo, nombre y una barra por objetivo; las barras se reparten 168 px. Toca y abre la hoja en esa categoría.
- **Hoja:** desde abajo en el celular; diálogo centrado de hasta 480 px en pantallas anchas. Usar `<dialog>`: resuelve foco y `Esc`.
- **Aviso:** fondo tinta, `role="status"`, por encima del botón principal sin taparlo.
- **Botones:** uno primario por pantalla, abajo, de 52 px. Todo lo tocable mide 44 px o más.
- **Campos:** etiqueta fija arriba, texto de 16 px (con menos, iPhone hace zoom), validación al salir del campo.

En pantallas anchas: barra lateral y dos columnas, vitral a la izquierda y categorías a la derecha.

## Movimiento
- Vidrio nuevo: transición de `fill` de 700 ms con `--entra`.
- Hoja: sube en 320 ms con `--entra` y baja con `--sale`.
- Con `prefers-reduced-motion`, los cambios son inmediatos.

## Sonido
Escuchalos en `docs/escuchar-sonidos.html`.

| Archivo | Cuándo |
|---|---|
| `avance.mp3` | Se guardó y no se encendió ningún vidrio |
| `vidrio-<categoria>.mp3` | Se encendió al menos un vidrio |
| `objetivo-cumplido.mp3` | Se cumplió un objetivo |
| `cierre-de-ano.mp3` | Se cerró el último objetivo del año |
| `deshacer.mp3` | Se deshizo un avance |

Cada categoría tiene su nota, y las cinco forman una escala que suena bien en cualquier orden. El cierre de año toca las cinco. La intensidad crece con el logro: si todo festeja igual, nada se siente especial. `sonidoDeAvance()` elige cuál corresponde; suena uno solo por acción.

**Cómo implementarlo:**
- Web Audio (`AudioContext` + `decodeAudioData`), no `<audio>`: responde al instante.
- El navegador solo habilita audio después de un toque. Crear el contexto o llamar a `resume()` dentro del toque en "Guardar avance", **antes** de esperar a Supabase.
- Sonar cuando la base confirma, no antes.
- Si el audio falla, la app sigue sin mostrar error.
- En iPhone, el modo silencio puede callar los sonidos web. Por eso el logro siempre se ve además de oírse.
- `navigator.vibrate` no existe en todos los navegadores (Safari, por ejemplo): comprobar antes de usarlo. El botón de silenciar también apaga la vibración.

## Textos
Voseo, frases cortas, sin reto ni euforia. El botón dice qué hace: "Guardar avance", nunca "Aceptar". Meses en minúscula. "Ya no era para mí" y no "Abandonado".
