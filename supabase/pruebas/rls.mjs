// Prueba permisos y validaciones de la base en memoria, sin tocar Supabase.
// Uso: npm i -D @electric-sql/pglite && node supabase/pruebas/rls.mjs
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const dir = new URL('../migrations/', import.meta.url);
const leerMigraciones = () =>
  fs
    .readdirSync(dir)
    .sort()
    .map((f) => fs.readFileSync(new URL(f, dir), 'utf8'))
    .join('\n');
const db = new PGlite();
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;grant usage on schema auth,public to anon,authenticated;`);
await db.exec(await leerMigraciones());
const A = '00000000-0000-0000-0000-00000000000a',
  B = '00000000-0000-0000-0000-00000000000b';
await db.exec(`insert into auth.users values('${A}'),('${B}')`);
const as = async (u, q) => {
  await db.exec(`set role authenticated;select set_config('app.uid','${u}',false)`);
  try {
    return (await db.query(q)).rows;
  } catch (e) {
    return 'ERR ' + e.message;
  } finally {
    await db.exec('reset role');
  }
};
const ins = (c, t, x = '', y = '') =>
  `insert into objetivos(anio,categoria,titulo,tipo,empieza_en,termina_en${x}) values(2027,'${c}','Prueba','${t}','2027-01-01','2027-12-31'${y}) returning id`;
const [{ id }] = await as(A, ins('personal', 'cantidad', ',meta', ',10'));
const ok = (n, c) => (console.log(c ? 'ok  ' : 'MAL ', n), c || (process.exitCode = 1));
ok('B no ve objetivos de A', (await as(B, 'select * from objetivos')).length === 0);
ok('A ve el suyo', (await as(A, 'select * from objetivos')).length === 1);
ok(
  'B no puede anotar en lo de A',
  String(
    await as(B, `insert into avances(objetivo_id,fecha,valor) values('${id}','2027-01-02',1)`),
  ).includes('row-level'),
);
ok(
  'A anota',
  Array.isArray(
    await as(A, `insert into avances(objetivo_id,fecha,valor) values('${id}','2027-01-02',1)`),
  ),
);
ok('B no ve avances de A', (await as(B, 'select * from avances')).length === 0);
ok(
  'A no puede regalar objetivo a B',
  String(await as(A, `update objetivos set user_id='${B}'`)).startsWith('ERR'),
);
ok(
  'cantidad sin meta falla',
  String(await as(A, ins('personal', 'cantidad'))).includes('medicion_completa'),
);
ok(
  'frecuencia sin veces falla',
  String(await as(A, ins('personal', 'frecuencia', ',meta,periodo', ",40,'semana'"))).includes(
    'medicion_completa',
  ),
);
ok(
  'cambio 90 a 80 pasa',
  Array.isArray(await as(A, ins('personal', 'cambio', ',meta,valor_inicial', ',80,90'))),
);
for (let i = 0; i < 7; i++) await as(A, ins('finanzas', 'pasos'));
ok('octavo en categoria pasa', Array.isArray(await as(A, ins('finanzas', 'pasos'))));
ok('noveno en categoria falla', String(await as(A, ins('finanzas', 'pasos'))).includes('LIMITE'));
ok('B si puede en finanzas', Array.isArray(await as(B, ins('finanzas', 'pasos'))));
await db.exec('set role anon');
let e = '';
try {
  await db.query('select * from objetivos');
} catch (x) {
  e = x.message;
}
ok('anon no entra', e.includes('permission'));
