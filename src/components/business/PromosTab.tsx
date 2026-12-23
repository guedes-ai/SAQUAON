import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { api, EVENT_CATEGORIES, type BusinessDetails, type BusinessEvent, type BusinessEventInput, type EventCategory } from '../../lib/api';
import { categoryColor } from '../../lib/categories';
import { formatDateRangeShort, todayISO } from '../../lib/format';
import { translateDbError } from '../../lib/validation';
import { btnGhost, btnPrimary, Choice, Field, inputCls, Loading, Notice } from '../ui/Modal';
import { Umbrella } from '../Umbrella';
import type { Status } from './draft';
import { ConfirmRemove, formCls, RowButtons } from './listParts';

interface PromosTabProps {
  biz: BusinessDetails;
  onStatus: (status: Status) => void;
  onTyping: (typing: boolean) => void;
  onSaved: () => void;
  onSeePlans: () => void;
}

type Kind = BusinessEvent['tipo'];
type Values = Omit<BusinessEventInput, 'id' | 'comercianteId'>;

const PRO_LIMIT = 3;
const KINDS: { value: Kind; label: string }[] = [
  { value: 'promocao', label: 'Promoção' },
  { value: 'evento', label: 'Evento' },
];

const lastDay = (ev: BusinessEvent) => ev.dataFim || (ev.tipo === 'evento' ? ev.dataInicio : '');
const isOver = (ev: BusinessEvent) => lastDay(ev) !== '' && lastDay(ev) < todayISO();

const situation = (ev: BusinessEvent): { label: string; tone: string } => {
  if (isOver(ev)) return { label: 'Encerrada', tone: 'bg-areia-clara text-suave' };
  if (ev.dataInicio > todayISO()) return { label: 'Marcada', tone: 'bg-sol text-noite' };
  return { label: 'No ar', tone: 'bg-verde-claro text-verde' };
};

const when = (ev: BusinessEvent) =>
  ev.tipo === 'promocao' && !ev.dataFim ? `Desde ${formatDateRangeShort(ev.dataInicio)}` : formatDateRangeShort(ev.dataInicio, ev.dataFim || null);

const PromoForm: React.FC<{
  item?: BusinessEvent;
  allowPromo: boolean;
  busy: boolean;
  onTyping: (typing: boolean) => void;
  onSave: (values: Values) => void;
  onCancel: () => void;
}> = ({ item, allowPromo, busy, onTyping, onSave, onCancel }) => {
  const [form, setForm] = useState({
    tipo: item?.tipo ?? (allowPromo ? 'promocao' : 'evento') as Kind,
    titulo: item?.titulo ?? '',
    descricao: item?.descricao ?? '',
    dataInicio: item?.dataInicio ?? todayISO(),
    dataFim: item?.dataFim ?? '',
    horario: item?.horario ?? '',
    categoria: item?.categoria ?? ('Gastronomia' as EventCategory),
    linkUrl: item?.linkUrl ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const set = (patch: Partial<typeof form>) => {
    setForm((old) => ({ ...old, ...patch }));
    onTyping(true);
  };
  useEffect(() => () => onTyping(false), [onTyping]);
  const promo = form.tipo === 'promocao';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const titulo = form.titulo.trim();
    const linkUrl = form.linkUrl.trim();
    const next: typeof errors = {};
    if (titulo.length < 3) next.titulo = 'Escreva um título com pelo menos 3 letras.';
    if (!form.dataInicio) next.dataInicio = 'Escolha o dia em que começa.';
    if (form.dataFim && form.dataFim < form.dataInicio) next.dataFim = 'O fim não pode ser antes do começo.';
    if (linkUrl && !/^https?:\/\//i.test(linkUrl)) next.linkUrl = 'O link precisa começar com https://';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      tipo: form.tipo,
      titulo,
      descricao: form.descricao.trim() || null,
      dataInicio: form.dataInicio,
      dataFim: form.dataFim || null,
      horario: form.horario.trim() || null,
      categoria: promo ? null : form.categoria,
      linkUrl: linkUrl || null,
    });
  };

  return (
    <form onSubmit={submit} noValidate className={formCls}>
      <h3 className="text-2xl">{item ? 'Editar' : allowPromo ? 'Nova promoção ou evento' : 'Novo evento'}</h3>
      {allowPromo && <Choice label="O que é?" value={form.tipo} options={KINDS} onChange={(tipo) => set({ tipo })} onSand />}
      <Field label="Título" error={errors.titulo}>
        <input
          className={inputCls}
          value={form.titulo}
          maxLength={150}
          autoFocus
          placeholder={promo ? 'Açaí em dobro na terça' : 'Luau com música ao vivo'}
          aria-invalid={Boolean(errors.titulo)}
          onChange={(e) => set({ titulo: e.target.value })}
        />
      </Field>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Começa em" error={errors.dataInicio}>
          <input type="date" className={inputCls} value={form.dataInicio} aria-invalid={Boolean(errors.dataInicio)} onChange={(e) => set({ dataInicio: e.target.value })} />
        </Field>
        <Field label="Vai até" hint={promo ? 'Vazio se não tiver data para acabar' : 'Vazio se for um dia só'} error={errors.dataFim}>
          <input type="date" className={inputCls} value={form.dataFim} min={form.dataInicio} aria-invalid={Boolean(errors.dataFim)} onChange={(e) => set({ dataFim: e.target.value })} />
        </Field>
        <Field label="Horário (opcional)">
          <input className={inputCls} value={form.horario} maxLength={100} placeholder="18h às 22h" onChange={(e) => set({ horario: e.target.value })} />
        </Field>
        {!promo && (
          <Field label="Categoria">
            <select className={inputCls} value={form.categoria} onChange={(e) => set({ categoria: e.target.value as EventCategory })}>
              {EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        )}
      </div>
      <Field label="Descrição (opcional)">
        <textarea className={inputCls} rows={2} maxLength={1000} value={form.descricao} onChange={(e) => set({ descricao: e.target.value })} />
      </Field>
      <Field label="Link (opcional)" error={errors.linkUrl}>
        <input className={inputCls} type="url" value={form.linkUrl} placeholder="https://" aria-invalid={Boolean(errors.linkUrl)} onChange={(e) => set({ linkUrl: e.target.value })} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} {item ? 'Salvar' : 'Publicar'}
        </button>
        <button type="button" disabled={busy} className={btnGhost} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
};

export const PromosTab: React.FC<PromosTabProps> = ({ biz, onStatus, onTyping, onSaved, onSeePlans }) => {
  const [items, setItems] = useState<BusinessEvent[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => api.fetchEventosDoComerciante(biz.id).then(setItems).catch((e) => setLoadError(translateDbError(e))),
    [biz.id]
  );
  useEffect(() => void load(), [load]);

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    onStatus(null);
    try {
      await action();
      await load();
      setEditing(null);
      setRemoving(null);
      onSaved();
      onStatus({ kind: 'ok', text: done });
    } catch (err) {
      onStatus({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusy(false);
    }
  };

  const save = (id?: string) => (values: Values) =>
    void run(() => api.salvarEvento({ ...values, id, comercianteId: biz.id }), id ? 'Mudança salva.' : 'Publicado no seu perfil.');

  if (loadError) return <Notice kind="error">{loadError}</Notice>;
  if (!items) return <Loading />;

  const free = biz.plano === 'gratuito';
  const active = items.filter((ev) => ev.tipo === 'promocao' && !isOver(ev)).length;
  const full = biz.plano === 'pago' && active >= PRO_LIMIT;
  const allowPromo = !free && !full;
  const shown = [...items.filter((ev) => !isOver(ev)).reverse(), ...items.filter(isOver)];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {biz.plano === 'pago' ? (
          <div className="flex flex-[1_1_16rem] items-center gap-3">
            <span className="flex shrink-0 gap-1 text-elo" aria-hidden="true">
              {Array.from({ length: PRO_LIMIT }, (_, i) => (
                <Umbrella key={i} color={i < active ? categoryColor(biz.categoria) : undefined} turn={0.2} className="w-10" />
              ))}
            </span>
            <p className="leading-snug">
              <strong>{active} de {PRO_LIMIT}</strong> promoções do plano Pro em uso.
              {full && ' Para publicar outra, espere uma acabar ou exclua uma delas.'}
            </p>
          </div>
        ) : (
          <p className="flex-[1_1_16rem]">
            {free ? (
              <>
                No plano gratuito você divulga eventos. Promoções são dos planos Pro e Master.{' '}
                <button type="button" onClick={onSeePlans} className="elo cursor-pointer text-elo">Ver planos</button>
              </>
            ) : (
              'No plano Master você publica quantas promoções quiser.'
            )}
          </p>
        )}
        {editing !== 'novo' && (
          <button type="button" className={btnPrimary} onClick={() => setEditing('novo')}>
            <Plus className="h-5 w-5" /> {allowPromo ? 'Nova promoção' : 'Novo evento'}
          </button>
        )}
      </div>

      {editing === 'novo' && (
        <div className="mt-4">
          <PromoForm allowPromo={allowPromo} busy={busy} onTyping={onTyping} onSave={save()} onCancel={() => setEditing(null)} />
        </div>
      )}

      {shown.length === 0 ? (
        editing !== 'novo' && (
          <p className="mt-6 rounded-2xl bg-areia-clara px-6 py-10 text-center">
            Nada publicado ainda. {free ? 'Um luau ou uma aula aberta já chama gente.' : 'Um desconto ou um brinde já chama gente para o seu lugar.'}
          </p>
        )
      ) : (
        <ul className="mt-5 divide-y divide-linha border-t border-linha">
          {shown.map((ev) => {
            const { label, tone } = situation(ev);
            return editing === ev.id ? (
              <li key={ev.id}><PromoForm item={ev} allowPromo={allowPromo || ev.tipo === 'promocao'} busy={busy} onTyping={onTyping} onSave={save(ev.id)} onCancel={() => setEditing(null)} /></li>
            ) : removing === ev.id ? (
              <li key={ev.id}>
                <ConfirmRemove name={ev.titulo} busy={busy} onConfirm={() => void run(() => api.removerEvento(ev.id), 'Excluído do seu perfil.')} onCancel={() => setRemoving(null)} />
              </li>
            ) : (
              <li key={ev.id} className="flex items-start gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className={`font-display text-2xl leading-none font-extrabold tracking-tight ${isOver(ev) ? 'text-suave' : ''}`}>{when(ev)}</span>
                    <span className={`rounded-md px-2 py-1 text-sm leading-none font-bold ${tone}`}>{label}</span>
                  </p>
                  <p className="mt-2 text-lg leading-snug font-bold">{ev.titulo}</p>
                  <p className="text-suave">
                    {ev.tipo === 'promocao' ? 'Promoção' : 'Evento'}
                    {ev.horario && `, ${ev.horario}`}
                  </p>
                </div>
                <RowButtons name={ev.titulo} onEdit={() => { setEditing(ev.id); setRemoving(null); }} onRemove={() => { setRemoving(ev.id); setEditing(null); }} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};
