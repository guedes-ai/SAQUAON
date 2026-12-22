import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Link2, Loader2, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import {
  api,
  EVENT_CATEGORIES,
  type BusinessDetails,
  type BusinessEvent,
  type DailyStat,
  type EventCategory,
  type Product,
} from '../lib/api';
import {
  formatWhatsappDisplay,
  translateDbError,
  validateBusinessName,
  validateInstagram,
  validateOptionalText,
  validateWhatsapp,
} from '../lib/validation';
import { formatDateRange, formatPrice } from '../lib/format';
import { merchantShareUrl } from '../lib/links';
import type { MerchantCategory } from '../types';
import { btnDanger, btnGhost, btnPrimary, Field, inputCls, Loading, Modal, Notice, Tabs } from './ui/Modal';
import { PhotoUploader } from './PhotoUploader';

const CATEGORIAS: MerchantCategory[] = ['Quiosque', 'Restaurante', 'Escola de Surf', 'Pousada', 'Ambulante'];
const PLAN_LABEL = { gratuito: 'Gratuito', pago: 'Pro', premium: 'Master' } as const;
const TABS = [
  { id: 'dados', label: 'Dados' },
  { id: 'fotos', label: 'Fotos' },
  { id: 'cardapio', label: 'Cardápio / serviços' },
  { id: 'promocoes', label: 'Promoções e eventos' },
  { id: 'estatisticas', label: 'Estatísticas' },
];

const iconBtn = 'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-suave hover:bg-areia-clara hover:text-tinta';
const rowCls = 'flex items-center gap-1 py-2';
const formCls = 'space-y-5 rounded-2xl bg-areia-clara p-4 sm:p-6';
const checkCls = 'flex min-h-11 cursor-pointer items-center gap-2.5 font-bold';
const boxCls = 'h-5 w-5 cursor-pointer accent-[var(--elo)]';

interface Props {
  businessId: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export const MyBusinessModal: React.FC<Props> = ({ businessId, onClose, onSaved }) => {
  const [tab, setTab] = useState('dados');
  const [biz, setBiz] = useState<BusinessDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { merchants } = useData();
  const publicProfile = biz ? merchants.find((m) => m.id === biz.id) : undefined;

  useEffect(() => {
    if (!businessId) return;
    setBiz(null);
    setLoadError(null);
    setTab('dados');
    api.fetchComercianteDetalhe(businessId).then(setBiz).catch((e) => setLoadError(translateDbError(e)));
  }, [businessId]);

  return (
    <Modal open={!!businessId} onClose={onClose} wide fullMobile title={biz?.nome ?? 'Meu estabelecimento'} subtitle="Edite as informações que aparecem no site">
      {loadError && <Notice kind="error">{loadError}</Notice>}
      {!biz && !loadError && <Loading />}
      {biz && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="rounded-lg bg-areia-clara px-3 py-1 font-bold">Plano {PLAN_LABEL[biz.plano]}</span>
            {publicProfile ? (
              <a
                href={merchantShareUrl(publicProfile)}
                target="_blank"
                rel="noreferrer"
                className="elo text-elo"
              >
                Ver página pública
              </a>
            ) : (
              <span className="text-suave">Seu perfil ainda não aparece no site.</span>
            )}
          </div>
          <Tabs tabs={TABS} active={tab} onChange={setTab} sticky />
          {tab === 'dados' && <DadosTab biz={biz} onUpdated={(b) => { setBiz(b); onSaved(); }} onDeleted={() => { onSaved(); onClose(); }} />}
          {tab === 'fotos' && <FotosTab biz={biz} onUpdated={(b) => { setBiz(b); onSaved(); }} />}
          {tab === 'cardapio' && <CardapioTab biz={biz} onSaved={onSaved} />}
          {tab === 'promocoes' && <PromocoesTab biz={biz} onSaved={onSaved} />}
          {tab === 'estatisticas' && <EstatisticasTab biz={biz} />}
        </>
      )}
    </Modal>
  );
};

const sumLast = (rows: DailyStat[], days: number, key: 'visitas' | 'whatsapp' | 'rota') => {
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  const limit = since.toLocaleDateString('en-CA');
  return rows.filter((r) => r.dia >= limit).reduce((acc, r) => acc + r[key], 0);
};

const EstatisticasTab: React.FC<{ biz: BusinessDetails }> = ({ biz }) => {
  const { merchants } = useData();
  const [rows, setRows] = useState<DailyStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const merchant = merchants.find((m) => m.id === biz.id);
  const hasStats = biz.plano !== 'gratuito';

  useEffect(() => {
    if (!hasStats) return;
    setRows(null);
    setError(null);
    api.fetchEstatisticas(biz.id, 30).then(setRows).catch((e) => setError(translateDbError(e)));
  }, [biz.id, hasStats]);

  const copy = async () => {
    if (!merchant) return;
    try {
      await navigator.clipboard.writeText(merchantShareUrl(merchant));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copie o link do seu perfil:', merchantShareUrl(merchant));
    }
  };

  const chart = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const iso = d.toLocaleDateString('en-CA');
    return { iso, label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), visitas: rows?.find((r) => r.dia === iso)?.visitas ?? 0 };
  });
  const maxVisitas = Math.max(1, ...chart.map((c) => c.visitas));

  const cards: { key: 'visitas' | 'whatsapp' | 'rota'; label: string }[] = [
    { key: 'visitas', label: 'Visitas ao perfil' },
    { key: 'whatsapp', label: 'Cliques no WhatsApp' },
    { key: 'rota', label: 'Pedidos de rota' },
  ];

  return (
    <div className="space-y-8">
      {merchant && (
        <div>
          <h3 className="text-2xl">Link do seu perfil</h3>
          <p className="mt-1 text-suave">Divulgue no WhatsApp e no Instagram: quem abrir cai direto na sua página.</p>
          <div className="mt-3 flex gap-2">
            <input readOnly value={merchantShareUrl(merchant)} onFocus={(e) => e.currentTarget.select()} className={inputCls} aria-label="Link do perfil" />
            <button type="button" onClick={copy} className={`${btnGhost} shrink-0`}>
              {copied ? <Check className="h-5 w-5" /> : <Link2 className="h-5 w-5" />} {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      )}

      {!hasStats ? (
        <div className="rounded-2xl border-2 border-dashed border-tinta/40 px-5 py-8 text-center">
          <h3 className="text-2xl">Estatísticas fazem parte do plano pago</h3>
          <p className="mx-auto mt-2 max-w-[32em]">Veja quantas pessoas visitam seu perfil, chamam no WhatsApp e pedem rota até você.</p>
        </div>
      ) : error ? (
        <Notice kind="error">{error}</Notice>
      ) : !rows ? (
        <Loading />
      ) : (
        <>
          <dl className="grid gap-x-6 gap-y-6 sm:grid-cols-3">
            {cards.map((c) => (
              <div key={c.key}>
                <dt className="font-bold">{c.label}</dt>
                <dd>
                  <span className="mt-1 block font-display text-6xl leading-none font-extrabold tracking-tight">{sumLast(rows, 30, c.key)}</span>
                  <span className="mt-2 block text-suave">nos últimos 30 dias, {sumLast(rows, 7, c.key)} nos últimos 7</span>
                </dd>
              </div>
            ))}
          </dl>

          <div>
            <h3 className="text-2xl">Visitas por dia (últimos 14 dias)</h3>
            <div className="mt-4 flex h-36 items-end gap-1.5 border-b border-tinta/40" role="img" aria-label={`Visitas por dia: ${chart.map((c) => `${c.label}, ${c.visitas}`).join('; ')}`}>
              {chart.map((c) => (
                <div key={c.iso} className="flex h-full flex-1 items-end" title={`${c.label}: ${c.visitas} visitas`}>
                  <div className="w-full rounded-t bg-elo" style={{ height: `${(c.visitas / maxVisitas) * 100}%` }} />
                </div>
              ))}
            </div>
            <p className="mt-1.5 flex justify-between text-sm text-suave"><span>{chart[0].label}</span><span>{chart[chart.length - 1].label}</span></p>
          </div>
          <p className="text-sm text-suave">Cada pessoa conta uma visita por sessão do navegador. Cliques no WhatsApp e pedidos de rota contam toda vez.</p>
        </>
      )}
    </div>
  );
};

const DadosTab: React.FC<{ biz: BusinessDetails; onUpdated: (b: BusinessDetails) => void; onDeleted: () => void }> = ({ biz, onUpdated, onDeleted }) => {
  const { beaches } = useData();
  const [f, setF] = useState({
    nome: biz.nome,
    categoria: biz.categoria,
    descricao: biz.descricao,
    endereco: biz.endereco,
    praiaId: biz.praiaId ?? '',
    whatsapp: formatWhatsappDisplay(biz.whatsapp),
    instagram: biz.instagram,
    horario: biz.horario,
    faixaPreco: biz.faixaPreco,
    comodidades: biz.comodidades.join(', '),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const nome = validateBusinessName(f.nome);
    const wpp = validateWhatsapp(f.whatsapp);
    const insta = validateInstagram(f.instagram);
    const desc = validateOptionalText(f.descricao, 300, 'A descrição');
    const end = validateOptionalText(f.endereco, 200, 'O endereço');
    const hor = validateOptionalText(f.horario, 200, 'O horário');
    const comodidades = f.comodidades.split(',').map((s) => s.trim()).filter(Boolean);
    const errs: Record<string, string> = {};
    if (nome.error) errs.nome = nome.error;
    if (wpp.error) errs.whatsapp = wpp.error;
    if (insta.error) errs.instagram = insta.error;
    if (desc.error) errs.descricao = desc.error;
    if (end.error) errs.endereco = end.error;
    if (hor.error) errs.horario = hor.error;
    if (comodidades.length > 20) errs.comodidades = 'Use no máximo 20 comodidades.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const patch = {
        nome: nome.value,
        categoria: f.categoria,
        descricao: desc.value,
        endereco: end.value,
        praiaId: f.praiaId || null,
        whatsapp: wpp.value,
        instagram: insta.value,
        horario: hor.value,
        faixaPreco: f.faixaPreco,
        comodidades,
      };
      await api.atualizarComerciante(biz.id, patch);
      onUpdated({ ...biz, ...patch });
      setMsg({ kind: 'ok', text: 'Alterações salvas.' });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <h3 className="text-2xl">Informações básicas</h3>
      <Field label="Nome do estabelecimento" error={errors.nome}>
        <input className={inputCls} value={f.nome} onChange={set('nome')} maxLength={120} />
      </Field>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Categoria">
          <select className={inputCls} value={f.categoria} onChange={set('categoria')}>
            {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Praia">
          <select className={inputCls} value={f.praiaId} onChange={set('praiaId')}>
            <option value="">Outra região</option>
            {beaches.map((b) => <option key={b.dbId} value={b.dbId}>{b.name}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Descrição" hint={`${f.descricao.length}/300`} error={errors.descricao}>
        <textarea className={inputCls} rows={3} value={f.descricao} onChange={set('descricao')} maxLength={300} />
      </Field>
      <h3 className="border-t border-linha pt-6 text-2xl">Contato e localização</h3>
      <Field label="Endereço ou ponto de referência" error={errors.endereco}>
        <input className={inputCls} value={f.endereco} onChange={set('endereco')} maxLength={200} />
      </Field>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="WhatsApp" error={errors.whatsapp}>
          <input className={inputCls} value={f.whatsapp} onChange={set('whatsapp')} inputMode="tel" placeholder="(22) 99876-5432" />
        </Field>
        <Field label="Instagram" error={errors.instagram}>
          <input className={inputCls} value={f.instagram} onChange={set('instagram')} placeholder="@seunegocio" />
        </Field>
      </div>
      <h3 className="border-t border-linha pt-6 text-2xl">Funcionamento</h3>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Horário de funcionamento" error={errors.horario}>
          <input className={inputCls} value={f.horario} onChange={set('horario')} placeholder="Todos os dias, 9h às 18h" maxLength={200} />
        </Field>
        <Field label="Faixa de preço">
          <select className={inputCls} value={f.faixaPreco} onChange={set('faixaPreco')}>
            <option value="">Não informar</option>
            <option value="$">$ (econômico)</option>
            <option value="$$">$$ (moderado)</option>
            <option value="$$$">$$$ (premium)</option>
          </select>
        </Field>
      </div>
      <Field label="Comodidades" hint="Separe por vírgula. Ex.: Wi-Fi, Estacionamento, Chuveiro" error={errors.comodidades}>
        <input className={inputCls} value={f.comodidades} onChange={set('comodidades')} />
      </Field>
      <button type="button" disabled={saving} aria-expanded={delOpen} className={btnDanger} onClick={() => setDelOpen((v) => !v)}>
        <Trash2 className="h-5 w-5" /> Excluir estabelecimento
      </button>
      {delOpen && <DeleteConfirm biz={biz} onDeleted={onDeleted} onCancel={() => setDelOpen(false)} />}
      <div className="sticky -bottom-6 -mx-5 -mb-6 flex justify-end border-t border-linha bg-papel px-5 py-4 sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:px-7">
        <button type="submit" disabled={saving} className={`${btnPrimary} max-sm:w-full`}>
          {saving && <Loader2 className="h-5 w-5 animate-spin" />} Salvar alterações
        </button>
      </div>
    </form>
  );
};

const DeleteConfirm: React.FC<{ biz: BusinessDetails; onDeleted: () => void; onCancel: () => void }> = ({ biz, onDeleted, onCancel }) => {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === biz.nome.trim().toLowerCase();

  const remove = async () => {
    if (!matches) return;
    setBusy(true);
    setError(null);
    try {
      await api.removerComerciante(biz.id);
      onDeleted();
    } catch (err) {
      setError(translateDbError(err));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl bg-telha-clara p-4 sm:p-5">
      <p className="text-telha">
        Isso apaga o estabelecimento do site e também as fotos, o cardápio, as promoções e as avaliações. Não dá para desfazer.
        Para confirmar, digite o nome: <strong>{biz.nome}</strong>
      </p>
      {error && <Notice kind="error">{error}</Notice>}
      <input
        className={inputCls}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
        placeholder={biz.nome}
        aria-label="Digite o nome para confirmar"
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!matches || busy} className="botao botao--perigo botao--menor" onClick={() => void remove()}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} Excluir definitivamente
        </button>
        <button type="button" disabled={busy} className={btnGhost} onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
};

const FotosTab: React.FC<{ biz: BusinessDetails; onUpdated: (b: BusinessDetails) => void }> = ({ biz, onUpdated }) => {
  const [fotos, setFotos] = useState<string[]>(biz.fotos);
  const [saved, setSaved] = useState<string[]>(biz.fotos);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const fotosRef = useRef(fotos);
  const savedRef = useRef(saved);
  fotosRef.current = fotos;
  savedRef.current = saved;

  const dirty = fotos.length !== saved.length || fotos.some((u, i) => u !== saved[i]);

  useEffect(() => () => {
    const orphans = fotosRef.current.filter((u) => !savedRef.current.includes(u));
    orphans.forEach((u) => void api.removerFoto(u).catch(() => undefined));
  }, []);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.atualizarComerciante(biz.id, { fotos });
      const removed = saved.filter((u) => !fotos.includes(u));
      await Promise.all(removed.map((u) => api.removerFoto(u).catch(() => undefined)));
      setSaved(fotos);
      onUpdated({ ...biz, fotos });
      setMsg({ kind: 'ok', text: 'Fotos salvas.' });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    const added = fotos.filter((u) => !saved.includes(u));
    added.forEach((u) => void api.removerFoto(u).catch(() => undefined));
    setFotos(saved);
    setMsg(null);
  };

  return (
    <div className="space-y-4">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <p>A primeira foto é a capa que aparece na vitrine do site. As mudanças só valem depois de clicar em salvar.</p>
      <PhotoUploader urls={fotos} onChange={(u) => { setFotos(u); setMsg(null); }} folder={biz.id} max={10} deferRemove />
      <div className="flex flex-col-reverse gap-3 border-t border-linha pt-5 sm:flex-row sm:justify-end">
        {dirty && <button type="button" disabled={saving} className={btnGhost} onClick={discard}>Descartar alterações</button>}
        <button type="button" disabled={!dirty || saving} className={btnPrimary} onClick={() => void save()}>
          {saving && <Loader2 className="h-5 w-5 animate-spin" />} Salvar fotos
        </button>
      </div>
    </div>
  );
};

const emptyProduct = { id: '', nome: '', preco: '', aPartirDe: false, descricao: '', ativo: true };

const CardapioTab: React.FC<{ biz: BusinessDetails; onSaved: () => void }> = ({ biz, onSaved }) => {
  const [items, setItems] = useState<Product[] | null>(null);
  const [form, setForm] = useState(emptyProduct);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const load = useCallback(
    () => api.fetchProdutos(biz.id).then(setItems).catch((e) => setMsg({ kind: 'error', text: translateDbError(e) })),
    [biz.id]
  );
  useEffect(() => void load(), [load]);

  const run = async (fn: () => Promise<void>, okText?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      await load();
      onSaved();
      if (okText) setMsg({ kind: 'ok', text: okText });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = form.nome.trim();
    const preco = Number(form.preco.replace(',', '.'));
    if (nome.length < 2) return setMsg({ kind: 'error', text: 'Informe o nome (mínimo 2 letras).' });
    if (!Number.isFinite(preco) || preco < 0 || form.preco.trim() === '') return setMsg({ kind: 'error', text: 'Informe um preço válido, como 25,90.' });
    if (form.descricao.length > 500) return setMsg({ kind: 'error', text: 'A descrição pode ter no máximo 500 caracteres.' });
    void run(async () => {
      await api.salvarProduto({
        id: form.id || undefined,
        comercianteId: biz.id,
        nome,
        preco: Math.round(preco * 100) / 100,
        aPartirDe: form.aPartirDe,
        descricao: form.descricao.trim() || null,
        ativo: form.ativo,
      });
      setForm(emptyProduct);
      setEditing(false);
    }, 'Item salvo.');
  };

  return (
    <div className="space-y-6">
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-suave">Nenhum item ainda. Adicione o primeiro abaixo.</p>
      ) : (
        <ul className="divide-y divide-linha">
          {items.map((p) => (
            <li key={p.id} className={rowCls}>
              <button
                type="button"
                title={p.destaque ? 'Remover destaque' : 'Marcar como destaque da vitrine'}
                onClick={() => void run(() => api.definirProdutoDestaque(biz.id, p.destaque ? null : p.id))}
                aria-pressed={p.destaque}
                className={`${iconBtn} -ml-2`}
              >
                <Star className={`h-5.5 w-5.5 ${p.destaque ? 'fill-sol text-tinta' : ''}`} strokeWidth={1.5} />
              </button>
              <div className="min-w-0 flex-1">
                <p className={`truncate font-bold ${p.ativo ? '' : 'text-suave line-through'}`}>{p.nome}</p>
                <p className="text-suave">{formatPrice(p.preco, p.aPartirDe)}{p.ativo ? '' : ', oculto'}</p>
              </div>
              <button type="button" aria-label="Editar" className={iconBtn} onClick={() => {
                setForm({ id: p.id, nome: p.nome, preco: String(p.preco).replace('.', ','), aPartirDe: p.aPartirDe, descricao: p.descricao, ativo: p.ativo });
                setEditing(true);
              }}><Pencil className="h-5 w-5" /></button>
              <button type="button" aria-label="Excluir" className={`${iconBtn} -mr-2 hover:text-telha`} onClick={() => {
                if (window.confirm(`Excluir "${p.nome}"?`)) void run(() => api.removerProduto(p.id));
              }}><Trash2 className="h-5 w-5" /></button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} noValidate className={formCls}>
        <h3 className="text-2xl">{editing ? 'Editar item' : 'Novo item'}</h3>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[1fr_160px]">
          <Field label="Nome">
            <input className={inputCls} value={form.nome} maxLength={120} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </Field>
          <Field label="Preço (R$)">
            <input className={inputCls} value={form.preco} inputMode="decimal" placeholder="25,90" onChange={(e) => setForm({ ...form, preco: e.target.value })} />
          </Field>
        </div>
        <Field label="Descrição (opcional)">
          <textarea className={inputCls} rows={2} maxLength={500} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </Field>
        <div className="flex flex-wrap gap-x-7">
          <label className={checkCls}><input type="checkbox" className={boxCls} checked={form.aPartirDe} onChange={(e) => setForm({ ...form, aPartirDe: e.target.checked })} /> Preço "a partir de"</label>
          <label className={checkCls}><input type="checkbox" className={boxCls} checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} /> Visível no site</label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />} {editing ? 'Salvar item' : 'Adicionar item'}
          </button>
          {editing && <button type="button" className={btnGhost} onClick={() => { setForm(emptyProduct); setEditing(false); }}>Cancelar</button>}
        </div>
      </form>
    </div>
  );
};

const emptyEvent = { id: '', tipo: 'promocao' as 'promocao' | 'evento', titulo: '', descricao: '', dataInicio: '', dataFim: '', horario: '', categoria: 'Gastronomia' as EventCategory, linkUrl: '' };
const PLANO_NOME: Record<string, string> = { gratuito: 'Gratuito (sem promoções)', pago: 'Pro (até 3 promoções ativas)', premium: 'Master (promoções ilimitadas)' };

const PromocoesTab: React.FC<{ biz: BusinessDetails; onSaved: () => void }> = ({ biz, onSaved }) => {
  const [items, setItems] = useState<BusinessEvent[] | null>(null);
  const [form, setForm] = useState(emptyEvent);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const load = useCallback(
    () => api.fetchEventosDoComerciante(biz.id).then(setItems).catch((e) => setMsg({ kind: 'error', text: translateDbError(e) })),
    [biz.id]
  );
  useEffect(() => void load(), [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const titulo = form.titulo.trim();
    if (titulo.length < 3) return setMsg({ kind: 'error', text: 'O título precisa ter pelo menos 3 letras.' });
    if (!form.dataInicio) return setMsg({ kind: 'error', text: 'Informe a data de início.' });
    if (form.dataFim && form.dataFim < form.dataInicio) return setMsg({ kind: 'error', text: 'A data final não pode ser antes da inicial.' });
    if (form.linkUrl && !/^https?:\/\//i.test(form.linkUrl)) return setMsg({ kind: 'error', text: 'O link precisa começar com http:// ou https://.' });
    setBusy(true);
    try {
      await api.salvarEvento({
        id: form.id || undefined,
        comercianteId: biz.id,
        tipo: form.tipo,
        titulo,
        descricao: form.descricao.trim() || null,
        dataInicio: form.dataInicio,
        dataFim: form.dataFim || null,
        horario: form.horario.trim() || null,
        categoria: form.tipo === 'evento' ? form.categoria : null,
        linkUrl: form.linkUrl.trim() || null,
      });
      setForm(emptyEvent);
      setEditing(false);
      await load();
      onSaved();
      setMsg({ kind: 'ok', text: 'Salvo.' });
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir "${titulo}"?`)) return;
    try {
      await api.removerEvento(id);
      await load();
      onSaved();
    } catch (err) {
      setMsg({ kind: 'error', text: translateDbError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <p>Seu plano: <b>{PLANO_NOME[biz.plano]}</b></p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {items === null ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-suave">Nada cadastrado ainda.</p>
      ) : (
        <ul className="divide-y divide-linha">
          {items.map((ev) => (
            <li key={ev.id} className={rowCls}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{ev.titulo}</p>
                <p className="text-suave">
                  {ev.tipo === 'promocao' ? 'Promoção' : 'Evento'}, {formatDateRange(ev.dataInicio, ev.dataFim || null)}
                </p>
              </div>
              <button type="button" aria-label="Editar" className={iconBtn} onClick={() => {
                setForm({ id: ev.id, tipo: ev.tipo, titulo: ev.titulo, descricao: ev.descricao, dataInicio: ev.dataInicio, dataFim: ev.dataFim, horario: ev.horario, categoria: ev.categoria ?? 'Gastronomia', linkUrl: ev.linkUrl });
                setEditing(true);
              }}><Pencil className="h-5 w-5" /></button>
              <button type="button" aria-label="Excluir" className={`${iconBtn} -mr-2 hover:text-telha`} onClick={() => void remove(ev.id, ev.titulo)}><Trash2 className="h-5 w-5" /></button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} noValidate className={formCls}>
        <h3 className="text-2xl">{editing ? 'Editar' : 'Nova promoção ou evento'}</h3>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field label="Tipo">
            <select className={inputCls} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as 'promocao' | 'evento' })}>
              <option value="promocao">Promoção</option>
              <option value="evento">Evento</option>
            </select>
          </Field>
          {form.tipo === 'evento' && (
            <Field label="Categoria">
              <select className={inputCls} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value as EventCategory })}>
                {EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          )}
        </div>
        <Field label="Título">
          <input className={inputCls} value={form.titulo} maxLength={150} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
        </Field>
        <Field label="Descrição (opcional)">
          <textarea className={inputCls} rows={2} maxLength={1000} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
        </Field>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
          <Field label="Início"><input type="date" className={inputCls} value={form.dataInicio} onChange={(e) => setForm({ ...form, dataInicio: e.target.value })} /></Field>
          <Field label="Fim (opcional)"><input type="date" className={inputCls} value={form.dataFim} onChange={(e) => setForm({ ...form, dataFim: e.target.value })} /></Field>
          <Field label="Horário"><input className={inputCls} value={form.horario} maxLength={100} placeholder="18h às 22h" onChange={(e) => setForm({ ...form, horario: e.target.value })} /></Field>
        </div>
        <Field label="Link (opcional)">
          <input className={inputCls} value={form.linkUrl} placeholder="https://" onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} />
        </Field>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />} {editing ? 'Salvar' : 'Adicionar'}
          </button>
          {editing && <button type="button" className={btnGhost} onClick={() => { setForm(emptyEvent); setEditing(false); }}>Cancelar</button>}
        </div>
      </form>
    </div>
  );
};
