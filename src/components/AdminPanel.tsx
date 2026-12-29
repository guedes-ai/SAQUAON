import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BadgeCheck, Search } from 'lucide-react';
import {
  api,
  type AdminBusiness,
  type AdminReport,
  type AdminUser,
  type ReportStatus,
} from '../lib/api';
import { translateDbError } from '../lib/validation';
import type { PlanCode, UserType } from '../types';
import { EventsTab, useEventInbox, type EventInbox } from './AdminEvents';
import { btnDanger, btnGhost, btnPrimary, inputCls, Loading, Modal, Notice, Pill } from './ui/Modal';

const PLANOS: { id: PlanCode; label: string }[] = [
  { id: 'gratuito', label: 'Gratuito' },
  { id: 'pago', label: 'Pro' },
  { id: 'premium', label: 'Master' },
];
const TIPOS: UserType[] = ['turista', 'morador', 'comerciante', 'administrador'];
const MOTIVO: Record<string, string> = { spam: 'Spam', ofensivo: 'Ofensivo', falso: 'Falso', outro: 'Outro' };
const ALVO: Record<string, string> = { publicacao: 'Publicação', comentario: 'Comentário', estabelecimento: 'Estabelecimento' };
const STATUS_STYLE: Record<AdminBusiness['status'], string> = {
  ativo: 'bg-verde-claro text-verde',
  inativo: 'bg-areia-clara text-suave',
  suspenso: 'bg-telha-clara text-telha',
};
const STATUS_LABEL: Record<AdminBusiness['status'], string> = { ativo: 'Ativo', inativo: 'Inativo', suspenso: 'Suspenso' };
const chip = 'rounded-lg px-2.5 py-1 text-sm font-bold';
const cardCls = 'space-y-4 rounded-2xl border border-linha p-4 sm:p-5';
const emptyCls = 'rounded-2xl bg-areia-clara px-4 py-10 text-center';
const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

type BizFilter = 'todos' | 'pendentes' | 'suspensos';

interface Summary {
  openReports: number;
  businesses: number;
  pendingPlans: number;
  suspended: number;
  users: number;
}

type TabId = 'resumo' | 'eventos' | 'denuncias' | 'estabelecimentos' | 'usuarios';

export const AdminPanel: React.FC<{ open: boolean; onClose: () => void; onChanged: () => void }> = ({ open, onClose, onChanged }) => {
  const [tab, setTab] = useState<TabId>('resumo');
  const [openReports, setOpenReports] = useState(0);
  const [bizFilter, setBizFilter] = useState<BizFilter>('todos');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const inbox = useEventInbox();
  const tablist = useRef<HTMLDivElement>(null);

  useEffect(() => {
    tablist.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [tab]);

  const loadSummary = useCallback(async () => {
    setSummaryError(null);
    try {
      const [reports, businesses, users] = await Promise.all([
        api.adminFetchDenuncias('aberta'),
        api.adminFetchComerciantes(),
        api.adminFetchUsuarios(),
      ]);
      setSummary({
        openReports: reports.length,
        businesses: businesses.length,
        pendingPlans: businesses.filter((b) => b.planoSolicitado && b.planoSolicitado !== b.plano).length,
        suspended: businesses.filter((b) => b.status === 'suspenso').length,
        users: users.length,
      });
      setOpenReports(reports.length);
    } catch (err) {
      setSummaryError(translateDbError(err));
    }
  }, []);

  useEffect(() => {
    if (open && tab === 'resumo') void loadSummary();
  }, [open, tab, loadSummary]);

  const goBusinesses = (filter: BizFilter) => {
    setBizFilter(filter);
    setTab('estabelecimentos');
  };

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'eventos', label: 'Eventos', badge: inbox.toReview },
    { id: 'denuncias', label: 'Denúncias', badge: openReports },
    { id: 'estabelecimentos', label: 'Estabelecimentos' },
    { id: 'usuarios', label: 'Usuários' },
  ];

  return (
    <Modal open={open} onClose={onClose} large fullMobile title="Painel do administrador" subtitle="Só administradores veem esta área">
      <div className="md:grid md:grid-cols-[13rem_1fr] md:gap-9">
        <div
          ref={tablist}
          role="tablist"
          aria-label="Áreas do painel"
          className="no-scrollbar sticky -top-1 z-10 -mx-5 -mt-1 mb-6 flex gap-1.5 overflow-x-auto border-b border-linha bg-papel px-5 pt-1 pb-3 sm:-mx-7 sm:px-7 md:top-0 md:mx-0 md:mb-0 md:flex-col md:self-start md:overflow-visible md:border-0 md:px-0 md:pb-0"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex min-h-12 shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-xl px-4 text-left text-lg font-bold transition-colors ${
                tab === t.id ? 'bg-mar text-white' : 'hover:bg-areia-clara'
              }`}
            >
              {t.label}
              {t.badge ? <span className="min-w-6 rounded-lg bg-sol px-1.5 text-center text-sm leading-6 text-noite">{t.badge}</span> : null}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="min-w-0">
          {tab === 'resumo' && (
            <OverviewTab
              summary={summary}
              error={summaryError}
              inbox={inbox}
              onGoEvents={() => setTab('eventos')}
              onGoReports={() => setTab('denuncias')}
              onGoBusinesses={goBusinesses}
              onGoUsers={() => setTab('usuarios')}
            />
          )}
          {tab === 'eventos' && <EventsTab inbox={inbox} />}
          {tab === 'denuncias' && <ReportsTab onCount={setOpenReports} onChanged={onChanged} />}
          {tab === 'estabelecimentos' && <BusinessesTab filter={bizFilter} onFilter={setBizFilter} onChanged={onChanged} />}
          {tab === 'usuarios' && <UsersTab />}
        </div>
      </div>
    </Modal>
  );
};

const SummaryCard: React.FC<{ value: number | string; label: string; hint: string; attention?: boolean; onClick: () => void }> = ({
  value,
  label,
  hint,
  attention = false,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex cursor-pointer items-center gap-4 rounded-2xl p-5 text-left transition-colors sm:flex-col sm:items-start sm:gap-3 ${
      attention ? 'bg-sol text-noite hover:bg-[#ffd767]' : 'bg-areia-clara hover:bg-areia'
    }`}
  >
    <span className="block min-w-14 font-display text-6xl leading-[0.9] font-extrabold tracking-tight">{value}</span>
    <span>
      <span className="block font-bold">{label}</span>
      <span className="mt-0.5 block text-sm underline underline-offset-3">{hint}</span>
    </span>
  </button>
);

const OverviewTab: React.FC<{
  summary: Summary | null;
  error: string | null;
  inbox: EventInbox;
  onGoEvents: () => void;
  onGoReports: () => void;
  onGoBusinesses: (f: BizFilter) => void;
  onGoUsers: () => void;
}> = ({ summary, error, inbox, onGoEvents, onGoReports, onGoBusinesses, onGoUsers }) => {
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!summary) return <Loading />;

  const eventsToApprove = inbox.toReview;
  const allClear = !inbox.searching && !inbox.searchFailed && eventsToApprove + summary.openReports + summary.pendingPlans === 0;

  return (
    <div>
      <h3 className="text-3xl">{allClear ? 'Tudo em dia' : 'Para resolver'}</h3>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          value={inbox.searching ? '...' : inbox.searchFailed ? '–' : eventsToApprove}
          label="Eventos para aprovar"
          hint={inbox.searching ? 'Procurando nas notícias' : inbox.searchFailed ? 'A busca não respondeu' : inbox.changes.length > 0 ? 'Tem data que pode ter mudado' : 'Ver eventos'}
          attention={eventsToApprove > 0}
          onClick={onGoEvents}
        />
        <SummaryCard value={summary.openReports} label="Denúncias abertas" hint="Ver denúncias" attention={summary.openReports > 0} onClick={onGoReports} />
        <SummaryCard
          value={summary.pendingPlans}
          label="Pedidos de plano"
          hint="Ver pedidos"
          attention={summary.pendingPlans > 0}
          onClick={() => onGoBusinesses('pendentes')}
        />
      </div>

      <h3 className="mt-9 text-3xl">No site</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SummaryCard
          value={summary.businesses}
          label="Estabelecimentos"
          hint={summary.suspended > 0 ? `${summary.suspended} ${summary.suspended === 1 ? 'suspenso' : 'suspensos'}` : 'Ver todos'}
          onClick={() => onGoBusinesses('todos')}
        />
        <SummaryCard value={inbox.events?.length ?? '...'} label="Eventos na agenda" hint="Ver eventos" onClick={onGoEvents} />
        <SummaryCard value={summary.users} label="Usuários" hint="Ver usuários" onClick={onGoUsers} />
      </div>
    </div>
  );
};

const ReportsTab: React.FC<{ onCount: (n: number) => void; onChanged: () => void }> = ({ onCount, onChanged }) => {
  const [filter, setFilter] = useState<ReportStatus | 'todas'>('aberta');
  const [items, setItems] = useState<AdminReport[] | null>(null);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await api.adminFetchDenuncias(filter));
      if (filter === 'aberta') onCount((await api.adminFetchDenuncias('aberta')).length);
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
      setItems([]);
    }
  }, [filter, onCount]);
  useEffect(() => void load(), [load]);

  const act = async (r: AdminReport, action: 'ocultar' | 'reexibir' | 'suspender' | 'resolver' | 'descartar' | 'reabrir') => {
    setBusyId(r.id);
    setMsg(null);
    try {
      if (action === 'ocultar' || action === 'reexibir') {
        await api.adminModerar(r.alvoTipo as 'publicacao' | 'comentario', r.alvoId, action === 'ocultar');
      }
      if (action === 'suspender') await api.adminAtualizarComerciante(r.alvoId, { status: 'suspenso' });
      const novo: ReportStatus = action === 'descartar' ? 'descartada' : action === 'reabrir' ? 'aberta' : action === 'reexibir' ? 'descartada' : 'resolvida';
      await api.adminResolverDenuncia(r.id, novo);
      await load();
      onChanged();
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filtrar denúncias">
        {([['aberta', 'Abertas'], ['resolvida', 'Resolvidas'], ['descartada', 'Descartadas'], ['todas', 'Todas']] as const).map(([id, label]) => (
          <Pill key={id} active={filter === id} onClick={() => setFilter(id)}>{label}</Pill>
        ))}
      </div>
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className={emptyCls}>Nenhuma denúncia por aqui.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((r) => (
            <li key={r.id} className={cardCls}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`${chip} bg-areia-clara`}>{ALVO[r.alvoTipo]}</span>
                <span className={`${chip} bg-sol text-noite`}>{MOTIVO[r.motivo]}</span>
                {r.alvoStatus && r.alvoStatus !== 'publicada' && r.alvoStatus !== 'ativo' && (
                  <span className={`${chip} bg-telha-clara text-telha`}>{r.alvoStatus}</span>
                )}
                <span className="ml-auto text-sm text-suave">{date(r.criadoEm)}, por {r.denunciante}</span>
              </div>
              <p className="text-lg break-words">“{r.resumo}”</p>
              {r.detalhe && <p className="text-suave">Detalhe: {r.detalhe}</p>}
              <div className="flex flex-wrap gap-2.5">
                {r.status === 'aberta' ? (
                  <>
                    {r.alvoTipo !== 'estabelecimento' && (
                      <button type="button" disabled={busyId === r.id} className={btnPrimary} onClick={() => void act(r, 'ocultar')}>Ocultar conteúdo e resolver</button>
                    )}
                    {r.alvoTipo === 'estabelecimento' && (
                      <button type="button" disabled={busyId === r.id} className={btnPrimary} onClick={() => void act(r, 'suspender')}>Suspender estabelecimento</button>
                    )}
                    <button type="button" disabled={busyId === r.id} className={btnGhost} onClick={() => void act(r, 'resolver')}>Marcar como resolvida</button>
                    <button type="button" disabled={busyId === r.id} className={btnGhost} onClick={() => void act(r, 'descartar')}>Descartar</button>
                  </>
                ) : (
                  <>
                    {r.alvoTipo !== 'estabelecimento' && r.alvoStatus === 'oculta' && (
                      <button type="button" disabled={busyId === r.id} className={btnGhost} onClick={() => void act(r, 'reexibir')}>Reexibir conteúdo</button>
                    )}
                    <button type="button" disabled={busyId === r.id} className={btnGhost} onClick={() => void act(r, 'reabrir')}>Reabrir</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const BusinessesTab: React.FC<{ filter: BizFilter; onFilter: (f: BizFilter) => void; onChanged: () => void }> = ({ filter, onFilter, onChanged }) => {
  const [items, setItems] = useState<AdminBusiness[] | null>(null);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    () => api.adminFetchComerciantes().then(setItems).catch((e) => { setMsg({ kind: 'error', text: translateDbError(e) }); setItems([]); }),
    []
  );
  useEffect(() => void load(), [load]);

  const patch = async (b: AdminBusiness, p: Parameters<typeof api.adminAtualizarComerciante>[1]) => {
    setBusyId(b.id);
    setMsg(null);
    try {
      await api.adminAtualizarComerciante(b.id, p);
      await load();
      onChanged();
      setMsg({ kind: 'ok', text: `“${b.nome}” atualizado.` });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (b: AdminBusiness) => {
    if (!window.confirm(`Excluir "${b.nome}" definitivamente? Isso apaga também fotos, cardápio, promoções e avaliações.`)) return;
    setBusyId(b.id);
    setMsg(null);
    try {
      await api.removerComerciante(b.id);
      await load();
      onChanged();
      setMsg({ kind: 'ok', text: `“${b.nome}” excluído.` });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusyId(null);
    }
  };

  const isPending = (b: AdminBusiness) => !!b.planoSolicitado && b.planoSolicitado !== b.plano;
  const all = items ?? [];
  const counts = { todos: all.length, pendentes: all.filter(isPending).length, suspensos: all.filter((b) => b.status === 'suspenso').length };
  const list = all
    .filter((b) => (filter === 'pendentes' ? isPending(b) : filter === 'suspensos' ? b.status === 'suspenso' : true))
    .filter((b) => `${b.nome} ${b.dono} ${b.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-suave" />
        <input className={`${inputCls} pl-12`} placeholder="Buscar por nome, dono ou e-mail" aria-label="Buscar estabelecimentos" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filtrar estabelecimentos">
        <Pill active={filter === 'todos'} onClick={() => onFilter('todos')}>Todos ({counts.todos})</Pill>
        <Pill active={filter === 'pendentes'} onClick={() => onFilter('pendentes')}>Pedidos de plano ({counts.pendentes})</Pill>
        <Pill active={filter === 'suspensos'} onClick={() => onFilter('suspensos')}>Suspensos ({counts.suspensos})</Pill>
      </div>
      {items === null ? (
        <Loading />
      ) : list.length === 0 ? (
        <p className={emptyCls}>Nenhum estabelecimento encontrado.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((b) => (
            <li key={b.id} className={cardCls}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-lg font-bold">
                    <span className="truncate">{b.nome}</span>
                    {b.verificado && <BadgeCheck className="h-5 w-5 shrink-0 text-elo" aria-label="Verificado" />}
                  </p>
                  <p className="break-words text-suave">{b.categoria}, {b.dono}, {b.email}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`${chip} ${STATUS_STYLE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
                  <span className="text-sm text-suave">{date(b.criadoEm)}</span>
                </div>
              </div>
              {isPending(b) && (
                <button type="button" disabled={busyId === b.id} className={btnPrimary}
                  onClick={() => void patch(b, { plano: b.planoSolicitado!, planoSolicitado: null })}>
                  Ativar plano pedido: {PLANOS.find((p) => p.id === b.planoSolicitado)?.label}
                </button>
              )}
              <div className="grid grid-cols-2 items-end gap-3 border-t border-linha pt-4 lg:grid-cols-4">
                <label className="font-bold">Plano
                  <select className={`${inputCls} mt-1`} disabled={busyId === b.id} value={b.plano} onChange={(e) => void patch(b, { plano: e.target.value as PlanCode })}>
                    {PLANOS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </label>
                <label className="font-bold">Status
                  <select className={`${inputCls} mt-1`} disabled={busyId === b.id} value={b.status} onChange={(e) => void patch(b, { status: e.target.value as AdminBusiness['status'] })}>
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                    <option value="suspenso">Suspenso</option>
                  </select>
                </label>
                <label className="flex min-h-[50px] cursor-pointer items-center gap-2.5 leading-tight font-bold">
                  <input type="checkbox" className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--elo)]" disabled={busyId === b.id} checked={b.verificado} onChange={(e) => void patch(b, { verificado: e.target.checked })} />
                  Selo verificado
                </label>
                <button type="button" disabled={busyId === b.id} className={btnDanger} onClick={() => void remove(b)}>
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const UsersTab: React.FC = () => {
  const [items, setItems] = useState<AdminUser[] | null>(null);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const load = useCallback(
    () => api.adminFetchUsuarios().then(setItems).catch((e) => { setMsg({ kind: 'error', text: translateDbError(e) }); setItems([]); }),
    []
  );
  useEffect(() => void load(), [load]);

  const change = async (u: AdminUser, tipo: UserType) => {
    if (tipo === 'administrador' && !window.confirm(`Dar acesso de administrador a ${u.nome}?`)) return;
    setMsg(null);
    try {
      await api.adminDefinirTipo(u.id, tipo);
      await load();
      setMsg({ kind: 'ok', text: `${u.nome} agora é ${tipo}.` });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    }
  };

  const list = (items ?? []).filter((u) => `${u.nome} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-suave" />
        <input className={`${inputCls} pl-12`} placeholder="Buscar por nome ou e-mail" aria-label="Buscar usuários" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {items === null ? (
        <Loading />
      ) : list.length === 0 ? (
        <p className={emptyCls}>Nenhum usuário encontrado.</p>
      ) : (
        <ul className="divide-y divide-linha border-y border-linha">
          {list.map((u) => (
            <li key={u.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mar font-bold text-white" aria-hidden="true">{initials(u.nome)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{u.nome}</p>
                <p className="truncate text-sm text-suave">{u.email}, desde {date(u.criadoEm)}</p>
              </div>
              <select className={`${inputCls} max-sm:col-span-2 sm:w-auto`} value={u.tipo} onChange={(e) => void change(u, e.target.value as UserType)} aria-label={`Tipo de ${u.nome}`}>
                {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
