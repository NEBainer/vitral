-- Vitral: esquema inicial.
-- Todo es privado: cada persona ve y edita solo lo suyo (RLS).

create table public.objetivos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  anio smallint not null check (anio between 2020 and 2100),
  categoria text not null
    check (categoria in ('finanzas', 'personal', 'bienestar', 'relaciones', 'profesional')),
  titulo text not null check (char_length(btrim(titulo)) between 3 and 120),
  por_que text check (char_length(por_que) <= 500),

  -- Cómo se mide
  tipo text not null check (tipo in ('cantidad', 'frecuencia', 'cambio', 'pasos')),
  meta numeric,            -- cantidad: total | frecuencia: períodos | cambio: valor final
  unidad text check (char_length(unidad) <= 30),  -- "libros", "kg", "$"
  veces smallint,          -- frecuencia: cuántas veces por período
  periodo text check (periodo in ('semana', 'mes')),
  valor_inicial numeric,   -- cambio: de dónde se parte

  empieza_en date not null,
  termina_en date not null,
  dificultad text check (dificultad in ('facil', 'desafiante', 'muy_dificil')),
  orden smallint not null default 0,

  -- Preparado para compartir. Hoy ninguna política lo usa: sigue siendo privado.
  visibilidad text not null default 'privado' check (visibilidad in ('privado', 'compartido')),

  -- Cierre de diciembre
  cierre text check (cierre in ('cumplido', 'a_medias', 'no_se_dio', 'ya_no_era_para_mi')),
  aprendizaje text check (char_length(aprendizaje) <= 1000),
  cerrado_en timestamptz,

  creado_en timestamptz not null default now(),

  check (termina_en >= empieza_en),
  check ((cierre is null) = (cerrado_en is null)),
  -- "is true" es clave: un check que da null se considera válido.
  constraint medicion_completa check ((
    case tipo
      when 'cantidad' then meta > 0
      when 'frecuencia' then meta >= 1 and meta = trunc(meta) and veces between 1 and 31 and periodo is not null
      when 'cambio' then meta is not null and valor_inicial is not null and meta <> valor_inicial
      when 'pasos' then true
    end
  ) is true)
);

create index objetivos_usuario_anio on public.objetivos (user_id, anio);

create table public.avances (
  id uuid primary key default gen_random_uuid(),
  objetivo_id uuid not null references public.objetivos (id) on delete cascade,
  fecha date not null,       -- fecha local, la manda el cliente
  valor numeric not null,    -- cantidad: lo que se suma | frecuencia: veces | cambio: valor medido
  nota text check (char_length(nota) <= 500),
  creado_en timestamptz not null default now()
);

create index avances_objetivo_fecha on public.avances (objetivo_id, fecha);

create table public.pasos (
  id uuid primary key default gen_random_uuid(),
  objetivo_id uuid not null references public.objetivos (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 120),
  orden smallint not null default 0,
  hecho_en date,
  nota text check (char_length(nota) <= 500)
);

create index pasos_objetivo on public.pasos (objetivo_id, orden);

-- Hasta 4 objetivos por categoría y año: es lo que entra en un pétalo.
create function public.limitar_objetivos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Evita que dos altas simultáneas pasen el límite.
  perform pg_advisory_xact_lock(
    hashtextextended(new.user_id::text || new.anio::text || new.categoria, 0));
  if (
    select count(*) from public.objetivos o
    where o.user_id = new.user_id and o.anio = new.anio
      and o.categoria = new.categoria and o.id <> new.id
  ) >= 4 then
    raise exception 'LIMITE_CATEGORIA' using errcode = 'P0001',
      hint = 'Hasta 4 objetivos por categoría y año.';
  end if;
  return new;
end;
$$;

create trigger limitar_objetivos
before insert or update of user_id, anio, categoria on public.objetivos
for each row execute function public.limitar_objetivos();

-- RLS: decide qué filas. GRANT: decide qué operaciones. Hacen falta los dos.
alter table public.objetivos enable row level security;
alter table public.avances enable row level security;
alter table public.pasos enable row level security;

create policy "objetivos propios" on public.objetivos
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "avances de objetivos propios" on public.avances
  for all to authenticated
  using (exists (select 1 from public.objetivos o
    where o.id = objetivo_id and o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.objetivos o
    where o.id = objetivo_id and o.user_id = (select auth.uid())));

create policy "pasos de objetivos propios" on public.pasos
  for all to authenticated
  using (exists (select 1 from public.objetivos o
    where o.id = objetivo_id and o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.objetivos o
    where o.id = objetivo_id and o.user_id = (select auth.uid())));

revoke all on public.objetivos, public.avances, public.pasos from anon;
grant select, insert, update, delete
  on public.objetivos, public.avances, public.pasos to authenticated;
