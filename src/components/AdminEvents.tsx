import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Loader2, Plus, RefreshCw } from 'lucide-react';
import { useData } from '../context/DataContext';
import { api, EVENT_CATEGORIES, type CityEvent, type CityEventInput, type EventCategory } from '../lib/api';
import { formatDateRange, todayISO } from '../lib/format';
import {
  fetchEventNews,
  findDateChanges,
  groupNews,
  isSameEvent,
  newsLinks,
  readDecisions,
  saveDecisions,
  type DateChange,
  type EventSuggestion,
} from '../lib/novidades';
import { translateDbError } from '../lib/validation';
import type { EventNewsReport } from '../types';
import { PhotoUploader } from './PhotoUploader';
import { btnDanger, btnGhost, btnPrimary, Field, inputCls, Loading, Notice, Pill } from './ui/Modal';

const shortDate = (iso: string) => iso.split('-').reverse().join('/');
const period = (start: string, end: string) => formatDateRange(start, end, true);
const lastDay = (e: { dataInicio: string; dataFim: string }) => e.dataFim || e.dataInicio;

export function useEventInbox() {
  const [report, setReport] = useState<EventNewsReport | null>(null);
  const [searching, setSearching] = useState(true);
  const [searchFailed, setSearchFailed] = useState(false);
  const [events, setEvents] = useState<CityEvent[] | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [decisions, setDecisions] = useState(readDecisions);

  const search = useCallback(async () => {
    setSearching(true);
    setSearchFailed(false);
    try {
      setReport(await fetchEventNews());
    } catch (err) {
      console.warn('Busca de eventos indisponível:', err);
      setSearchFailed(true);
    } finally {
      setSearching(false);
    }
  }, []);

  const loadEvents = useCallback(async () => {
    try {
      setEvents(await api.adminFetchEventos());
      setEventsError(null);
    } catch (err) {
      setEventsError(translateDbError(err));
    }
  }, []);

  useEffect(() => void search(), [search]);
  useEffect(() => void loadEvents(), [loadEvents]);
  useEffect(() => saveDecisions(decisions), [decisions]);

  const decide = useCallback((suggestion: EventSuggestion, decision: 'publicado' | 'descartado' | null) => {
    setDecisions((old) => {
      const next = { ...old };
      for (const link of newsLinks(suggestion)) {
        if (decision) next[link] = decision;
        else delete next[link];
      }
      return next;
    });
  }, []);

  const keepDate = useCallback((change: DateChange) => setDecisions((old) => ({ ...old, [change.key]: 'descartado' })), []);

  const items = report?.items ?? [];
  const changes = findDateChanges(events ?? [], items, todayISO()).filter((c) => !decisions[c.key]);
  const settled = new Set([...(events ?? []).map((e) => e.linkUrl), ...changes.map((c) => c.news.link)]);
  const suggestions = groupNews(items).filter((s) => !newsLinks(s).some((link) => settled.has(link)));
  const decisionOf = (s: EventSuggestion) => newsLinks(s).map((link) => decisions[link]).find(Boolean);
  const pending = suggestions.filter((s) => !decisionOf(s));

  return {
    report,
    searching,
    searchFailed,
    search,
    events,
    eventsError,
    loadEvents,
    decide,
    keepDate,
    changes,
    pending,
    toReview: changes.length + pending.length,
    discarded: suggestions.filter((s) => decisionOf(s) === 'descartado'),
  };
}

export type EventInbox = ReturnType<typeof useEventInbox>;

const EMPTY: CityEventInput = {
  titulo: '',
  categoria: 'Música & Cultura',
  dataInicio: '',
  dataFim: '',
  horario: '',
  local: '',
  descricao: '',
  linkUrl: '',
  imagemUrl: '',
};

function guessCategory(title: string): EventCategory {
  if (/surf|wsl|campeonato|torneio|corrida|maratona|travessia|regata|futev|esport|copa\b/i.test(title)) return 'Surf & Esporte';
  if (/gastron|sabor|culin|cerveja/i.test(title)) return 'Gastronomia';
  if (/sustent|ambient|mutir|adoç|limpeza/i.test(title)) return 'Sustentabilidade';
  return 'Música & Cultura';
}

const draftFrom = (s: EventSuggestion): CityEventInput => ({
  ...EMPTY,
  titulo: s.title.slice(0, 150),
  categoria: guessCategory(s.title),
  dataInicio: s.startDate ?? '',
  dataFim: s.endDate && s.endDate !== s.startDate ? s.endDate : '',
  linkUrl: s.link,
});

const EventForm: React.FC<{
  initial: CityEventInput;
  fromNews?: boolean;
  onSaved: (event: CityEventInput) => Promise<void>;
  onCancel: () => void;
}> = ({ initial, fromNews, onSaved, onCancel }) => {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !initial.id;
  const set = (patch: Partial<CityEventInput>) => setForm((old) => ({ ...old, ...patch }));

  const uploaded = useRef(new Set([initial.imagemUrl]));
  const keptPhoto = useRef(initial.imagemUrl);
  useEffect(
    () => () => uploaded.current.forEach((url) => url && url !== keptPhoto.current && void api.removerFoto(url).catch(() => undefined)),
    []
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: CityEventInput = {
      ...form,
      titulo: form.titulo.trim(),
      dataFim: form.dataFim === form.dataInicio ? '' : form.dataFim,
      horario: form.horario.trim(),
      local: form.local.trim(),
      descricao: form.descricao.trim(),
      linkUrl: form.linkUrl.trim(),
    };
    if (input.titulo.length < 3) return setError('O nome precisa ter pelo menos 3 letras.');
    if (!input.dataInicio) return setError('Informe o dia em que começa.');
    if (input.dataFim && input.dataFim < input.dataInicio) return setError('O último dia não pode ser antes do primeiro.');
    if (isNew && lastDay(input) < todayISO()) return setError('Essa data já passou. Confira o dia e o ano.');
    if (input.linkUrl && !/^https?:\/\//i.test(input.linkUrl)) return setError('O link precisa começar com http:// ou https://.');
    setError(null);
    setBusy(true);
    try {
      await api.adminSalvarEvento(input);
      keptPhoto.current = input.imagemUrl;
      await onSaved(input);
    } catch (err) {
      setError(translateDbError(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field label="Nome do evento" hint={fromNews ? 'Troque a manchete pelo nome do evento, como “Réveillon 2027”.' : undefined}>
        <input className={inputCls} value={form.titulo} maxLength={150} onChange={(e) => set({ titulo: e.target.value })} />
      </Field>
      <div className="grid gap-x-4 gap-y-5 lg:grid-cols-3">
        <Field label="Primeiro dia">
          <input type="date" className={inputCls} value={form.dataInicio} onChange={(e) => set({ dataInicio: e.target.value })} />
        </Field>
        <Field label="Último dia" hint="Vazio se for um dia só">
          <input type="date" className={inputCls} value={form.dataFim} min={form.dataInicio} onChange={(e) => set({ dataFim: e.target.value })} />
        </Field>
        <Field label="Horário (opcional)">
          <input className={inputCls} value={form.horario} maxLength={100} placeholder="A partir das 18h" onChange={(e) => set({ horario: e.target.value })} />
        </Field>
      </div>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Local (opcional)">
          <input className={inputCls} value={form.local} maxLength={200} placeholder="Praça Oscar de Macedo Soares" onChange={(e) => set({ local: e.target.value })} />
        </Field>
        <Field label="Categoria">
          <select className={inputCls} value={form.categoria} onChange={(e) => set({ categoria: e.target.value as EventCategory })}>
            {EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Descrição (opcional)" hint="Escreva com as suas palavras, sem copiar o texto da notícia.">
        <textarea className={inputCls} rows={3} maxLength={1000} value={form.descricao} onChange={(e) => set({ descricao: e.target.value })} />
      </Field>
      <Field label="Link para saber mais (opcional)">
        <input className={inputCls} type="url" value={form.linkUrl} placeholder="https://" onChange={(e) => set({ linkUrl: e.target.value })} />
      </Field>
      <div>
        <p className="mb-1.5 font-bold">Foto (opcional)</p>
        <PhotoUploader
          url={form.imagemUrl}
          onChange={(url) => {
            uploaded.current.add(url);
            set({ imagemUrl: url });
          }}
          folder="eventos"
          deferRemove
        />
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} {isNew ? 'Publicar na agenda' : 'Salvar'}
        </button>
        <button type="button" disabled={busy} className={btnGhost} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
};

type View = 'aprovar' | 'agenda' | 'descartados';

const cardCls = 'space-y-5 rounded-2xl border border-linha p-4 sm:p-5';
const emptyCls = 'rounded-2xl bg-areia-clara px-4 py-10 text-center';
const dateCls = 'font-display text-[1.75rem] leading-tight font-extrabold tracking-tight';

const ExternalLink: React.FC<{ href: string; className: string; children: React.ReactNode }> = ({ href, className, children }) => (
  <a href={href} target="_blank" rel="noreferrer" className={className}>{children}</a>
);

export const EventsTab: React.FC<{ inbox: EventInbox }> = ({ inbox }) => {
  const { refreshEvents } = useData();
  const { report, events, changes, pending, discarded } = inbox;
  const [view, setView] = useState<View>('aprovar');
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const today = todayISO();
  const upcoming = (events ?? []).filter((e) => lastDay(e) >= today);
  const past = (events ?? []).filter((e) => lastDay(e) < today).reverse();

  const go = (next: View) => {
    setView(next);
    setEditing(null);
    setMsg(null);
  };

  const saved = async (title: string, text: string) => {
    await Promise.all([inbox.loadEvents(), refreshEvents()]);
    setEditing(null);
    setMsg({ kind: 'ok', text: `“${title}” ${text}` });
  };

  const remove = async (event: CityEvent) => {
    if (!window.confirm(`Tirar "${event.titulo}" da agenda? Não dá para desfazer.`)) return;
    try {
      await api.removerEvento(event.id);
      if (event.imagemUrl) void api.removerFoto(event.imagemUrl).catch(() => undefined);
      await saved(event.titulo, 'saiu da agenda.');
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    }
  };

  const renderSuggestion = (s: EventSuggestion) => {
    const similar = (events ?? []).find((e) => isSameEvent(s, { title: e.titulo, startDate: e.dataInicio, endDate: lastDay(e) }));
    return (
      <li key={s.link} className={cardCls}>
        <div>
          <p className={dateCls}>
            {s.startDate && s.endDate ? period(s.startDate, s.endDate) : s.endDate ? `até ${period(s.endDate, s.endDate)}` : 'Sem data na notícia'}
          </p>
          <p className="mt-1.5 text-lg font-bold">{s.title}</p>
          <p className="mt-1 text-suave">
            {s.source}, {shortDate(s.publishedAt)}.
            {s.dateText && <> Data tirada do trecho “{s.dateText}”.</>}
            {s.others.length > 0 && (
              <>
                {' '}Também saiu em{' '}
                {s.others.map((n, i) => (
                  <React.Fragment key={n.link}>
                    {i > 0 && ', '}
                    <ExternalLink href={n.link} className="underline underline-offset-2">{n.source}</ExternalLink>
                  </React.Fragment>
                ))}
                .
              </>
            )}
          </p>
          {similar && (
            <p className="mt-3 rounded-xl bg-sol px-4 py-2.5 font-bold text-noite">
              Parece com “{similar.titulo}”, que já está na agenda.
            </p>
          )}
        </div>
        {editing === s.link ? (
          <EventForm
            initial={draftFrom(s)}
            fromNews
            onCancel={() => setEditing(null)}
            onSaved={async (event) => {
              await saved(event.titulo, 'já está na agenda do site.');
              if (!newsLinks(s).includes(event.linkUrl)) inbox.decide(s, 'publicado');
            }}
          />
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {view === 'descartados' ? (
              <button type="button" className={btnPrimary} onClick={() => inbox.decide(s, null)}>Trazer de volta</button>
            ) : (
              <button type="button" className={btnPrimary} onClick={() => { setEditing(s.link); setMsg(null); }}>Conferir e publicar</button>
            )}
            <ExternalLink href={s.link} className={btnGhost}>Ver notícia <ArrowUpRight className="h-5 w-5" /></ExternalLink>
            {view === 'aprovar' && <button type="button" className={btnGhost} onClick={() => inbox.decide(s, 'descartado')}>Descartar</button>}
          </div>
        )}
      </li>
    );
  };

  const renderChange = (c: DateChange) => (
    <li key={c.key} className={cardCls}>
      <div>
        <p className="mb-4 rounded-xl bg-sol px-4 py-2.5 font-bold text-noite">
          A data pode ter mudado. Na agenda está {period(c.event.dataInicio, lastDay(c.event))}.
        </p>
        <p className={dateCls}>{period(c.startDate, c.endDate)}</p>
        <p className="mt-1.5 text-lg font-bold">{c.event.titulo}</p>
        <p className="mt-1 text-suave">
          {c.news.source}, {shortDate(c.news.publishedAt)}: “{c.news.title}”.
          {c.news.dateText && <> Data tirada do trecho “{c.news.dateText}”.</>}
        </p>
      </div>
      {editing === c.key ? (
        <EventForm
          initial={{ ...c.event, dataInicio: c.startDate, dataFim: c.endDate === c.startDate ? '' : c.endDate, linkUrl: c.linkUrl }}
          onCancel={() => setEditing(null)}
          onSaved={(event) => saved(event.titulo, 'foi atualizado.')}
        />
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className={btnPrimary} onClick={() => { setEditing(c.key); setMsg(null); }}>Conferir e trocar</button>
          <ExternalLink href={c.news.link} className={btnGhost}>Ver notícia <ArrowUpRight className="h-5 w-5" /></ExternalLink>
          <button type="button" className={btnGhost} onClick={() => inbox.keepDate(c)}>Manter a data</button>
        </div>
      )}
    </li>
  );

  const renderEvent = (e: CityEvent) => (
    <li key={e.id} className={cardCls}>
      <div>
        <p className={dateCls}>{period(e.dataInicio, lastDay(e))}</p>
        <p className="mt-1.5 text-lg font-bold">{e.titulo}</p>
        <p className="mt-1 text-suave">{[e.local, e.horario].filter(Boolean).join(', ') || e.categoria}</p>
      </div>
      {editing === e.id ? (
        <EventForm initial={e} onCancel={() => setEditing(null)} onSaved={(event) => saved(event.titulo, 'foi atualizado.')} />
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className={btnGhost} onClick={() => { setEditing(e.id); setMsg(null); }}>Editar</button>
          <button type="button" className={btnDanger} onClick={() => void remove(e)}>Excluir</button>
        </div>
      )}
    </li>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filtrar eventos">
          <Pill active={view === 'aprovar'} onClick={() => go('aprovar')}>Para aprovar ({inbox.toReview})</Pill>
          <Pill active={view === 'agenda'} onClick={() => go('agenda')}>Na agenda ({events?.length ?? 0})</Pill>
          {(discarded.length > 0 || view === 'descartados') && (
            <Pill active={view === 'descartados'} onClick={() => go('descartados')}>Descartados ({discarded.length})</Pill>
          )}
        </div>
        {editing !== 'novo' && (
          <button type="button" className={btnGhost} onClick={() => { go('agenda'); setEditing('novo'); }}>
            <Plus className="h-5 w-5" /> Novo evento
          </button>
        )}
      </div>

      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {inbox.eventsError && <Notice kind="error">{inbox.eventsError}</Notice>}

      {view === 'aprovar' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[34em]">
              O site procura eventos nas notícias da Prefeitura, do ErreJota Notícias e da Folha do Leste, e avisa se a data de um evento da agenda
              mudar. Nada muda sem a sua aprovação.
            </p>
            <button type="button" disabled={inbox.searching} className={btnGhost} onClick={() => void inbox.search()}>
              <RefreshCw className={`h-5 w-5 ${inbox.searching ? 'animate-spin' : ''}`} />
              {inbox.searching ? 'Procurando' : 'Procurar de novo'}
            </button>
          </div>
          {inbox.searchFailed && <Notice kind="error">A busca não respondeu agora. Tente de novo ou use “Novo evento” para cadastrar na mão.</Notice>}
          {report && report.failed.length > 0 && !inbox.searchFailed && (
            <Notice kind="error">Sem resposta agora: {report.failed.join(', ')}. Pode faltar algum evento nesta lista.</Notice>
          )}
          {(inbox.searching && !report) || (!events && !inbox.eventsError) ? (
            <Loading>Procurando nas notícias...</Loading>
          ) : inbox.toReview > 0 ? (
            <ul className="space-y-4">
              {changes.map(renderChange)}
              {pending.map(renderSuggestion)}
            </ul>
          ) : (
            !inbox.searchFailed && <p className={emptyCls}>Nenhum evento novo nas notícias. Quando sair um, ele aparece aqui.</p>
          )}
        </>
      )}

      {view === 'agenda' && (
        <>
          {editing === 'novo' && (
            <div className={cardCls}>
              <p className={dateCls}>Novo evento</p>
              <EventForm initial={EMPTY} onCancel={() => setEditing(null)} onSaved={(event) => saved(event.titulo, 'já está na agenda do site.')} />
            </div>
          )}
          {!events ? (
            !inbox.eventsError && <Loading />
          ) : (
            <>
              {upcoming.length > 0 ? (
                <ul className="space-y-4">{upcoming.map(renderEvent)}</ul>
              ) : (
                <p className={emptyCls}>Nenhum evento marcado por enquanto.</p>
              )}
              {past.length > 0 && (
                <>
                  <h3 className="pt-3 text-2xl">Já aconteceu</h3>
                  <ul className="space-y-4">{past.map(renderEvent)}</ul>
                </>
              )}
            </>
          )}
        </>
      )}

      {view === 'descartados' && (
        <>
          <p className="text-suave">Esta lista fica guardada só neste navegador.</p>
          {discarded.length > 0 ? (
            <ul className="space-y-4">{discarded.map(renderSuggestion)}</ul>
          ) : (
            <p className={emptyCls}>Nada descartado.</p>
          )}
        </>
      )}
    </div>
  );
};
