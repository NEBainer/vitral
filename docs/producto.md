# Producto

## Para qué
Escribir los objetivos del año, anotar avances en segundos, ver el progreso de forma gratificante y conservar los años anteriores.

**Sale mal si:** cargar un avance da pereza, si la app hace sentir culpa o si se pierden los datos de un año.

## Categorías
Finanzas, Personal, Bienestar, Relaciones y Profesional. Son fijas. Hasta **8 objetivos por categoría y año**, que es lo que entra en un pétalo sin que los vidrios dejen de distinguirse; puede haber categorías vacías.

## Cuatro formas de medir

| Tipo | Ejemplo | Qué se anota | Se cumple cuando |
|---|---|---|---|
| Cantidad | Leer 12 libros | Lo que se suma: +1 | La suma llega a la meta |
| Frecuencia | Entrenar 3 veces por semana, 40 semanas | Cada vez que se hizo | Hay 40 semanas completas |
| Cambio | Pasar de 6 a 12 dominadas | El valor de hoy | Se alcanza el valor final |
| Pasos | Rendir una certificación | Se tilda un paso | Están todos hechos |

- **Frecuencia:** 2 de 3 veces suma dos tercios de semana al progreso, pero para cumplir cuentan las semanas completas. Hacer de más una semana no compensa otra. La semana va de lunes a domingo.
- **40 semanas por defecto, no 52:** deja lugar para vacaciones y semanas malas. Por mes, el valor por defecto es 12. Se puede editar.
- **Cambio:** cuenta el mejor valor alcanzado. Un retroceso se ve en el historial, pero no apaga vidrios.

## Reglas del vitral
- Las cinco categorías ocupan lo mismo. Cada pétalo se divide en un tramo por objetivo.
- El primer avance enciende un vidrio. El último se enciende solo al cumplir. Excepción: en "cambio", un valor que no mejora el de partida se guarda, pero no enciende nada.
- Lo pendiente es gris, nunca rojo. No hay rachas ni contadores que vuelvan a cero.
- Agregar o borrar un objetivo redistribuye el pétalo. Es esperable.

## Crear un objetivo (2 pasos)
1. Categoría, qué querés lograr y por qué te importa.
2. Cómo se mide, hasta cuándo y qué tan posible lo ves.

Las letras **SMART** (específico, medible, alcanzable, relevante, con plazo) se encienden al responder. Son una guía: **no bloquean** la creación.

- Si el texto empieza con "Dejar de", "No", "Evitar", "Parar de" o "Abandonar", se sugiere escribirlo en positivo. En la v1 la sugerencia es un texto fijo con un ejemplo, sin IA.
- "Muy difícil" sugiere achicarlo.
- El año viene puesto en el actual y se puede cambiar por uno anterior, desde 2020, para armar el historial. En diciembre se suma el que viene. Un año que ya pasó se completa y se cierra desde "Años".
- "Empieza en" es opcional (por defecto, hoy). Si es futuro, el objetivo aparece como "Empieza en abril" y no pide avances.

## Anotar un avance
Hoja desde abajo: categoría, objetivo, cantidad, nota opcional y "Guardar avance". La fecha es hoy y se puede cambiar por una anterior. Al guardar se muestra un aviso con "Deshacer" durante 7 segundos.

El control cambia según el tipo: `−/+` en cantidad y frecuencia, campo numérico en cambio, lista para tildar en pasos.

## Cumplir
Celebración a pantalla completa con el tramo encendido y el "por qué me importa" que se escribió al crear. Aparece **una sola vez**, cuando el progreso pasa de menos de 1 a 1. Si se deshace y se vuelve a cumplir, aparece de nuevo.

## Cierre de año
Desde el 1 de diciembre aparece "Cerrar 2027" en la pantalla del año. Se recorre objetivo por objetivo: Lo cumplí / Quedó a medias / No se dio / Ya no era para mí, y "¿Qué te llevás?" (opcional). Se puede dejar y retomar. "Ya no era para mí" se puede usar en cualquier momento del año.

Con todo cerrado, el año pasa a solo lectura en la interfaz, con opción de reabrir.

- Un objetivo cerrado queda en solo lectura y no pide avances. Se puede reabrir solo ese o el año entero. Reabrir conserva lo escrito en "¿Qué te llevás?"; al reabrir el año, lo marcado "Ya no era para mí" sigue cerrado.
- El año cuenta como cerrado recién desde el 1 de diciembre: descartar el único objetivo en marzo no lo cierra.
- "5 de 9 cumplidos" cuenta lo que la persona eligió al cerrar, no el progreso calculado.
- Con el año cerrado, en diciembre la pantalla principal pasa al próximo si ya tiene objetivos.

## Años
Desde acá se agregan objetivos de años anteriores.

Galería de vitrales, uno por año, con "5 de 9 cumplidos". Al tocar uno se ven sus objetivos y aprendizajes.

## Alcance
- **Primera versión (para arrancar el año):** entrar, crear, editar y borrar objetivos, anotar avances, vitral, sonidos y celebración.
- **Después:** detalle con historial, cierre, años anteriores.
- **Segunda versión:** compartir objetivos entre los dos, colores a elección, foto de recuerdo, uso sin conexión.
- **No va:** rachas, puntos, rankings, notificaciones, consejos con IA.

## Diferencias con el mockup
Donde no coincidan, vale este documento:
- El mockup suma "+1 semana" en frecuencia. En la app se anota **cada vez** ("+1 vez") y las semanas se calculan solas.
- En frecuencia, al paso 2 le falta un campo: **"¿Durante cuántas semanas?"** (o meses), con 40 (o 12) ya cargado. Si el plazo es más corto, el valor sugerido baja en proporción.
- En pasos, el paso 2 pide la lista de pasos, no solo la cantidad.
- "Agregar foto de recuerdo" no va en la primera versión. El botón principal de la celebración es "Ver mi año".
- El detalle del mockup usa un panel de 12 vidrios. En la app, el panel tiene tantos vidrios como el tramo del objetivo.
