import React, { useCallback, useEffect, useState } from 'react';
import { EyeOff, Loader2, Plus, Star } from 'lucide-react';
import { api, type Product, type ProductInput } from '../../lib/api';
import { categoryMenu, findCategory } from '../../lib/categories';
import { formatPrice } from '../../lib/format';
import { translateDbError } from '../../lib/validation';
import { btnGhost, btnPrimary, Field, inputCls, Loading, Notice } from '../ui/Modal';
import { BeachThingDrawing } from '../Umbrella';
import type { Status } from './draft';
import { ConfirmRemove, formCls, iconBtn, RowButtons } from './listParts';

interface MenuTabProps {
  businessId: string;
  category: string;
  onStatus: (status: Status) => void;
  onTyping: (typing: boolean) => void;
  onSaved: () => void;
}

type Values = Omit<ProductInput, 'id' | 'comercianteId'>;

const checkCls = 'flex min-h-11 cursor-pointer items-center gap-2.5 font-bold';
const boxCls = 'h-5 w-5 cursor-pointer accent-[var(--elo)]';

interface ItemFormProps {
  item?: Product;
  example?: string;
  busy: boolean;
  onTyping: (typing: boolean) => void;
  onSave: (values: Values) => void;
  onCancel: () => void;
}

const ItemForm: React.FC<ItemFormProps> = ({ item, example, busy, onTyping, onSave, onCancel }) => {
  const [form, setForm] = useState({
    nome: item?.nome ?? '',
    preco: item ? item.preco.toFixed(2).replace('.', ',') : '',
    aPartirDe: item?.aPartirDe ?? false,
    descricao: item?.descricao ?? '',
    ativo: item?.ativo ?? true,
  });
  const [errors, setErrors] = useState<{ nome?: string; preco?: string }>({});
  const set = (patch: Partial<typeof form>) => {
    setForm((old) => ({ ...old, ...patch }));
    onTyping(true);
  };
  useEffect(() => () => onTyping(false), [onTyping]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = form.nome.trim();
    const typed = form.preco.trim();
    const preco = Number(typed.includes(',') ? typed.replace(/\./g, '').replace(',', '.') : typed);
    const next = {
      nome: nome.length < 2 ? 'Escreva o nome do item.' : undefined,
      preco: !typed || !Number.isFinite(preco) || preco < 0 ? 'Escreva o preço, como 25,90.' : undefined,
    };
    setErrors(next);
    if (next.nome || next.preco) return;
    onSave({ nome, preco: Math.round(preco * 100) / 100, aPartirDe: form.aPartirDe, descricao: form.descricao.trim() || null, ativo: form.ativo });
  };

  return (
    <form onSubmit={submit} noValidate className={formCls}>
      <h3 className="text-2xl">{item ? 'Editar item' : 'Novo item'}</h3>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[1fr_170px]">
        <Field label="Nome" error={errors.nome}>
          <input className={inputCls} value={form.nome} maxLength={120} autoFocus placeholder={example} aria-invalid={Boolean(errors.nome)} onChange={(e) => set({ nome: e.target.value })} />
        </Field>
        <Field label="Preço" error={errors.preco}>
          <span className="relative block">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-bold text-suave">R$</span>
            <input className={`${inputCls} pl-12`} value={form.preco} inputMode="decimal" placeholder="25,90" aria-invalid={Boolean(errors.preco)} onChange={(e) => set({ preco: e.target.value })} />
          </span>
        </Field>
      </div>
      <Field label="Descrição (opcional)">
        <textarea className={inputCls} rows={2} maxLength={500} value={form.descricao} onChange={(e) => set({ descricao: e.target.value })} />
      </Field>
      <div className="flex flex-wrap gap-x-7">
        <label className={checkCls}>
          <input type="checkbox" className={boxCls} checked={form.aPartirDe} onChange={(e) => set({ aPartirDe: e.target.checked })} /> O preço é “a partir de”
        </label>
        <label className={checkCls}>
          <input type="checkbox" className={boxCls} checked={form.ativo} onChange={(e) => set({ ativo: e.target.checked })} /> Mostrar no site
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} {item ? 'Salvar item' : 'Adicionar item'}
        </button>
        <button type="button" disabled={busy} className={btnGhost} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
};

export const MenuTab: React.FC<MenuTabProps> = ({ businessId, category, onStatus, onTyping, onSaved }) => {
  const [items, setItems] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => api.fetchProdutos(businessId).then(setItems).catch((e) => setLoadError(translateDbError(e))),
    [businessId]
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
    void run(() => api.salvarProduto({ ...values, id, comercianteId: businessId }), id ? 'Item salvo.' : 'Item adicionado.');

  if (loadError) return <Notice kind="error">{loadError}</Notice>;
  if (!items) return <Loading />;

  const info = findCategory(category);
  const menu = categoryMenu(category);
  const form = <ItemForm example={info?.example} busy={busy} onTyping={onTyping} onSave={save()} onCancel={() => setEditing(null)} />;

  if (items.length === 0) {
    return editing === 'novo' ? form : (
      <div className="flex flex-col items-center rounded-2xl bg-areia-clara px-6 py-12 text-center">
        <BeachThingDrawing thing={info?.thing ?? 'prato'} rotation={-14} className="w-36" />
        <h3 className="mt-5 text-3xl">{menu === 'Cardápio' ? 'Seu cardápio está vazio' : `Sua lista de ${menu.toLowerCase()} está vazia`}</h3>
        <p className="mt-2 max-w-[26em]">Coloque o que você oferece, com o preço. O cliente vê antes de chamar no WhatsApp.</p>
        <button type="button" className={`${btnPrimary} mt-6`} onClick={() => setEditing('novo')}>
          <Plus className="h-5 w-5" /> Adicionar o primeiro item
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="flex-[1_1_15rem]">
          <Star className="mr-1.5 inline h-5 w-5 fill-sol align-[-3px] text-tinta" strokeWidth={1.5} aria-hidden="true" />
          A estrela escolhe o item que aparece na vitrine.
        </p>
        {editing !== 'novo' && (
          <button type="button" className={btnPrimary} onClick={() => setEditing('novo')}>
            <Plus className="h-5 w-5" /> Novo item
          </button>
        )}
      </div>
      {editing === 'novo' && <div className="mt-4">{form}</div>}

      <ul className="mt-4 divide-y divide-linha border-t border-linha">
        {items.map((p) =>
          editing === p.id ? (
            <li key={p.id}><ItemForm item={p} example={info?.example} busy={busy} onTyping={onTyping} onSave={save(p.id)} onCancel={() => setEditing(null)} /></li>
          ) : removing === p.id ? (
            <li key={p.id}>
              <ConfirmRemove name={p.nome} busy={busy} onConfirm={() => void run(() => api.removerProduto(p.id), 'Item excluído.')} onCancel={() => setRemoving(null)} />
            </li>
          ) : (
            <li key={p.id} className="flex items-start gap-2 py-4">
              <button
                type="button"
                disabled={busy}
                aria-pressed={p.destaque}
                aria-label={p.destaque ? `Tirar ${p.nome} da vitrine` : `Mostrar ${p.nome} na vitrine`}
                title={p.destaque ? 'Está na vitrine' : 'Mostrar na vitrine'}
                className={`${iconBtn} -mt-2 -ml-2.5`}
                onClick={() => void run(() => api.definirProdutoDestaque(businessId, p.destaque ? null : p.id), p.destaque ? 'Item tirado da vitrine.' : 'Esse item agora aparece na vitrine.')}
              >
                <Star className={`h-6 w-6 ${p.destaque ? 'fill-sol text-tinta' : ''}`} strokeWidth={1.5} />
              </button>
              <div className="min-w-0 flex-1 gap-6 sm:flex">
                <div className={`min-w-0 flex-1 ${p.ativo ? '' : 'opacity-65'}`}>
                  <p className="text-lg leading-snug font-bold">{p.nome}</p>
                  {p.descricao && <p className="mt-0.5 line-clamp-2 leading-snug text-suave">{p.descricao}</p>}
                  {!p.ativo && (
                    <p className="mt-1 flex items-center gap-1.5 font-bold"><EyeOff className="h-4.5 w-4.5" /> Escondido do site</p>
                  )}
                </div>
                <p className="shrink-0 text-lg leading-snug font-bold max-sm:mt-1">{formatPrice(p.preco, p.aPartirDe)}</p>
              </div>
              <RowButtons name={p.nome} onEdit={() => { setEditing(p.id); setRemoving(null); }} onRemove={() => { setRemoving(p.id); setEditing(null); }} />
            </li>
          )
        )}
      </ul>
    </>
  );
};
