# Base de datos

Migraciones, en `supabase/migrations/`:
- `20261227000000_inicial.sql`: tablas, permisos y límites.
- `20261230000000_ocho_por_categoria.sql`: el máximo por categoría pasa de 4 a 8. El mismo número está en `MAX_OBJETIVOS_POR_CATEGORIA`: cambian juntos.

```
auth.users 1──N objetivos 1──N avances
                          1──N pasos
```

## Decisiones
- **El progreso no se guarda.** Se calcula de avances y pasos. Guardarlo obligaría a mantener dos verdades sincronizadas, y son pocos datos por año.
- **Una tabla `objetivos` con columna `tipo`,** no una por tipo: comparten casi todo. La restricción `medicion_completa` asegura que cada tipo tenga lo suyo.
- **No hay tabla de años.** Un año está cerrado cuando todos sus objetivos tienen `cierre`.
- **`visibilidad` existe, pero no hace nada todavía.** Queda lista para compartir sin migrar datos. Hoy todo es privado, diga lo que diga esa columna.
- **`avances.fecha` es `date`.** Importa el día que vivió la persona, no el instante. `creado_en` guarda el instante.

## Permisos
Dos capas, y hacen falta las dos:
- **`grant`** decide qué operaciones puede hacer un rol. En los proyectos nuevos de Supabase, una tabla sin `grant` no se ve desde la API.
- **RLS** decide sobre qué filas. `avances` y `pasos` heredan el dueño de su objetivo.

`node supabase/pruebas/rls.mjs` lo verifica con dos usuarios. Agregá un caso ahí con cada política nueva.

## Correspondencia con el dominio

| `tipo` | `Medicion` |
|---|---|
| cantidad | `{ meta }` |
| frecuencia | `{ meta, veces, periodo }` |
| cambio | `{ inicial: valor_inicial, meta }` |
| pasos | `{}` + `pasos[].hecho_en` → `hechoEn` |

## Traer un año
```ts
const { data, error } = await supabase
  .from('objetivos')
  .select('*, avances(id, fecha, valor, nota), pasos(id, titulo, orden, hecho_en, nota)')
  .eq('anio', anio)
  .order('orden');
```
Una consulta alcanza para toda la pantalla. No hace falta filtrar por usuario: lo hace RLS.

## Al insertar
`user_id` toma `auth.uid()` por defecto: no lo mandes. Un objetivo de tipo "pasos" necesita dos inserts; si falla el segundo, borrá el objetivo o pasá todo a una función SQL para que sea atómico.
