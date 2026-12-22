create table public.reacoes (
  publicacao_id uuid not null references public.publicacoes (id) on delete cascade,
  usuario_id    uuid not null references public.usuarios (id) on delete cascade,
  tipo          text not null check (tipo in ('curtir', 'amei', 'util')),
  criado_em     timestamptz not null default now(),
  primary key (publicacao_id, usuario_id)
);
create index reacoes_usuario_idx on public.reacoes (usuario_id);

alter table public.reacoes enable row level security;

create policy reacoes_select on public.reacoes for select to anon, authenticated
  using (exists (select 1 from public.publicacoes p where p.id = reacoes.publicacao_id));

create policy reacoes_insert on public.reacoes for insert to authenticated
  with check (
    usuario_id = (select auth.uid())
    and exists (select 1 from public.publicacoes p where p.id = publicacao_id and p.status = 'publicada')
  );

create policy reacoes_update on public.reacoes for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy reacoes_delete on public.reacoes for delete to authenticated
  using (usuario_id = (select auth.uid()));

revoke all on public.reacoes from anon, authenticated;

grant select (publicacao_id, tipo) on public.reacoes to anon;
grant select on public.reacoes to authenticated;
grant insert (publicacao_id, usuario_id, tipo) on public.reacoes to authenticated;
grant update (tipo) on public.reacoes to authenticated;
grant delete on public.reacoes to authenticated;
