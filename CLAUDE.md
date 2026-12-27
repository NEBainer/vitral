# Vitral

App para registrar objetivos anuales. El año es un vitral con cinco pétalos (categorías): cada avance enciende vidrios. La usan dos personas, sobre todo en el celular. Cada una ve solo lo suyo.

## Con quién trabajás
Ezequiel, técnico en programación, en Windows con Git Bash. Respondé en español rioplatense (voseo). Explicá el porqué de las decisiones, no solo el código. Si algo que pide tiene una alternativa mejor o un error conceptual, decíselo; si está bien resuelto, también. Si un pedido es ambiguo, preguntá antes de asumir.

## Leé según la tarea
- `docs/producto.md`: qué hace la app, reglas y alcance. **Manda sobre el mockup.**
- `docs/plan.md`: etapas y criterios de aceptación. Trabajá una por vez.
- `docs/diseno.md`: pantallas, componentes, sonido y movimiento.
- `docs/base-de-datos.md`: tablas, permisos y consultas.
- `docs/mockups/*.png`: cómo se ve. En `docs/mockups/fuente/` están los HTML con medidas exactas.
- Para cualquier pantalla, usá las skills `ux-ui-jiron-design` y `ux-ergonomia`.

## Stack
Angular 22 (standalone, signals, zoneless), TypeScript estricto, CSS propio con tokens, Supabase (Auth + Postgres), Vitest, PWA. Sin librerías de componentes ni de estado: no hacen falta para este tamaño.

## Comandos
- `npm start`: desarrollo en http://localhost:4200
- `npm test -- --watch=false`: tests
- `npm run build`: build de producción
- `node supabase/pruebas/rls.mjs`: permisos de la base, en memoria (requiere `npm i -D @electric-sql/pglite`)

## Estructura
```
src/app/dominio/     lógica pura con tests: progreso, vitral, sonidos. No importa Angular ni Supabase
src/app/datos/       servicios que hablan con Supabase
src/app/ui/          componentes reutilizables: vitral, hoja, aviso, boton
src/app/pantallas/   una carpeta por ruta, con lazy loading
src/estilos/         tokens.css
public/sonidos/      mp3
supabase/migrations/ SQL
```

## Reglas
- `src/app/dominio/` ya está hecho y testeado. Usalo, no lo reescribas. Si cambia una regla, primero el test.
- El progreso se calcula siempre con `calcularProgreso()`. No se guarda en la base.
- Colores, tamaños y duraciones salen de `tokens.css`. Si falta uno, agregalo ahí.
- `OnPush` ya es el valor por defecto en Angular 22: no lo declares ni uses `Eager`. Usá `input()`/`output()`, `@if`/`@for` con `track` por id, `inject()`.
- Supabase devuelve `{ data, error }`: revisá `error` siempre y mostralo con un aviso, sin perder lo que la persona escribió.
- Fechas de avances: día local en `AAAA-MM-DD`. No uses `toISOString()` para "hoy": en Argentina, desde las 21 h da el día siguiente.
- Todo cambio de base va en una migración nueva. No edites una ya aplicada.
- Toda tabla nueva lleva RLS **y** `grant` explícito.
- En el front va solo la publishable key. La secret key no entra al repo ni al navegador.
- Nada de objetivos reales en el repo (tests, capturas, seeds): son datos personales. Usá ejemplos.
- Código y nombres del dominio en español, sin tildes ni eñes en identificadores.

## Antes de dar algo por terminado
1. Tests y build pasan.
2. La pantalla se probó a 390 px y a 1280 px, con teclado y con error de red.
3. Se cumplen los criterios de la etapa en `docs/plan.md`; marcalos ahí.
4. Explicá qué hiciste y por qué en pocas líneas, y proponé el commit. No commitees sin que te lo pidan.
