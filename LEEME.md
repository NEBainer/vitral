# Vitral: cómo arrancar

Necesitás Node 22.22.3 o superior (o 24.15+). Verificalo con `node -v`.

## 1. Crear el proyecto
En Git Bash, parado en esta carpeta:

```bash
npx @angular/cli@22 new vitral --directory . --style css --ssr false --ai-config none --defaults
npm install @supabase/supabase-js @fontsource/figtree @fontsource/gabarito
npm install -D @electric-sql/pglite
npm test -- --watch=false
node supabase/pruebas/rls.mjs
```

El comando de Angular se suma a los archivos que ya están, sin pisarlos, e inicia el repo de Git.

## 2. Crear la base
1. Creá un proyecto en Supabase.
2. En el SQL Editor, pegá y ejecutá `supabase/migrations/20261227000000_inicial.sql`.
3. Tené a mano la URL del proyecto y la **publishable key**. La secret key no se usa.

## 3. Abrir Claude Code
```bash
claude
```

Primer mensaje:

> Leé CLAUDE.md y docs/plan.md. Hacé la etapa 0. Antes de escribir código, contame en pocas líneas qué vas a hacer y por qué.

Después, una etapa por conversación:

> Seguí con la etapa 1 de docs/plan.md. Usá las capturas de docs/mockups como referencia visual.

Al terminar cada etapa, probala vos y hacé un commit antes de seguir.
