-- El máximo por categoría y año pasa de 4 a 8.
-- Se reemplaza solo la función: el trigger `limitar_objetivos` ya la usa.
create or replace function public.limitar_objetivos()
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
  ) >= 8 then
    raise exception 'LIMITE_CATEGORIA' using errcode = 'P0001',
      hint = 'Hasta 8 objetivos por categoría y año.';
  end if;
  return new;
end;
$$;
