create table if not exists public.estatisticas_diarias (
  comerciante_id   uuid not null references public.comerciantes (id) on delete cascade,
  dia              date not null,
  visitas          int  not null default 0 check (visitas >= 0),
  cliques_whatsapp int  not null default 0 check (cliques_whatsapp >= 0),
  cliques_rota     int  not null default 0 check (cliques_rota >= 0),
  primary key (comerciante_id, dia)
);

alter table public.estatisticas_diarias enable row level security;

create policy estatisticas_select on public.estatisticas_diarias for select to authenticated
  using ((select private.gerencia_comerciante(comerciante_id)));

revoke all on public.estatisticas_diarias from anon, authenticated;
grant select on public.estatisticas_diarias to authenticated;

create or replace function public.registrar_evento(p_comerciante uuid, p_tipo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_tipo not in ('visita', 'whatsapp', 'rota') then
    raise exception 'Tipo de evento inválido.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.comerciantes c where c.id = p_comerciante and c.status = 'ativo'
  ) then
    return;
  end if;

  insert into public.estatisticas_diarias as e (comerciante_id, dia, visitas, cliques_whatsapp, cliques_rota)
  values (
    p_comerciante, v_dia,
    (p_tipo = 'visita')::int, (p_tipo = 'whatsapp')::int, (p_tipo = 'rota')::int
  )
  on conflict (comerciante_id, dia) do update set
    visitas          = e.visitas          + excluded.visitas,
    cliques_whatsapp = e.cliques_whatsapp + excluded.cliques_whatsapp,
    cliques_rota     = e.cliques_rota     + excluded.cliques_rota;
end;
$$;

revoke execute on function public.registrar_evento(uuid, text) from public;
grant execute on function public.registrar_evento(uuid, text) to anon, authenticated;
