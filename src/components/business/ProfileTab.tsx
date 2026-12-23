import React, { useState } from 'react';
import { Check, Loader2, Plus, Trash2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { api, type BusinessDetails } from '../../lib/api';
import { CATEGORIES } from '../../lib/categories';
import { translateDbError } from '../../lib/validation';
import type { MerchantCategory } from '../../types';
import { btnGhost, Choice, Field, inputCls, Notice } from '../ui/Modal';
import { Umbrella } from '../Umbrella';
import { MAX_AMENITIES, type BusinessDraft, type DraftErrors } from './draft';

interface ProfileTabProps {
  draft: BusinessDraft;
  errors: DraftErrors;
  onChange: (patch: Partial<BusinessDraft>) => void;
  onSubmit: () => void;
}

const PRICES: { value: BusinessDraft['faixaPreco']; label: string }[] = [
  { value: '$', label: '$ Econômico' },
  { value: '$$', label: '$$ Moderado' },
  { value: '$$$', label: '$$$ Premium' },
  { value: '', label: 'Não informar' },
];

const COMMON_AMENITIES = ['Wi-Fi', 'Estacionamento', 'Aceita cartão', 'Aceita Pix', 'Aceita pets', 'Acessível'];
const AMENITIES: Record<MerchantCategory, string[]> = {
  Quiosque: ['Ducha', 'Banheiro', 'Cadeiras e guarda-sol', 'Música ao vivo'],
  Restaurante: ['Banheiro', 'Música ao vivo', 'Menu infantil', 'Entrega'],
  'Escola de Surf': ['Prancha inclusa', 'Roupa de borracha', 'Instrutor certificado', 'Ducha'],
  Pousada: ['Café da manhã', 'Ar-condicionado', 'Piscina', 'Vista para o mar'],
  Ambulante: ['Entrega na areia', 'Bebida gelada'],
};

const same = (a: string, b: string) => a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');

const AmenityPicker: React.FC<{ category: MerchantCategory; value: string[]; onChange: (value: string[]) => void }> = ({ category, value, onChange }) => {
  const [typed, setTyped] = useState('');
  const suggestions = [...AMENITIES[category], ...COMMON_AMENITIES];
  const all = [...suggestions, ...value.filter((v) => !suggestions.some((s) => same(s, v)))];
  const full = value.length >= MAX_AMENITIES;

  const toggle = (name: string) =>
    onChange(value.some((v) => same(v, name)) ? value.filter((v) => !same(v, name)) : full ? value : [...value, name]);

  const add = () => {
    const name = typed.trim().replace(/\s+/g, ' ');
    if (!name || full) return;
    if (!value.some((v) => same(v, name))) onChange([...value, suggestions.find((s) => same(s, name)) ?? name]);
    setTyped('');
  };

  return (
    <div>
      <p className="mb-1.5 flex items-baseline justify-between gap-4 font-bold">
        O que tem no lugar
        <span className="text-sm font-normal text-suave">{full ? `Limite de ${MAX_AMENITIES}` : 'Toque para marcar'}</span>
      </p>
      <ul className="flex flex-wrap gap-2">
        {all.map((name) => {
          const on = value.some((v) => same(v, name));
          return (
            <li key={name}>
              <button
                type="button"
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => toggle(name)}
                className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl py-1.5 pr-3.5 pl-3 text-left leading-tight font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                  on ? 'bg-mar text-white hover:bg-mar-fundo' : 'bg-areia-clara hover:bg-areia'
                }`}
              >
                {on ? <Check className="h-4.5 w-4.5 shrink-0" strokeWidth={3} /> : <Plus className="h-4.5 w-4.5 shrink-0" />}
                {name}
              </button>
            </li>
          );
        })}
      </ul>
      {!full && (
        <div className="mt-3 flex gap-2.5">
          <input
            className={inputCls}
            value={typed}
            maxLength={40}
            placeholder="Outra coisa que você oferece"
            aria-label="Outra coisa que você oferece"
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              add();
            }}
          />
          <button type="button" disabled={!typed.trim()} onClick={add} className={`${btnGhost} shrink-0`}>
            Adicionar
          </button>
        </div>
      )}
    </div>
  );
};

export const ProfileTab: React.FC<ProfileTabProps> = ({ draft, errors, onChange, onSubmit }) => {
  const { beaches } = useData();
  const text = (key: 'nome' | 'descricao' | 'endereco' | 'whatsapp' | 'instagram' | 'horario') => ({
    className: inputCls,
    value: draft[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ [key]: e.target.value }),
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-10"
    >
      <section className="space-y-5">
        <Choice
          label="Que tipo de lugar é o seu?"
          value={draft.categoria}
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.id, art: <Umbrella color={c.color} turn={c.turn} className="w-10" /> }))}
          onChange={(categoria) => onChange({ categoria })}
        />
        <Field label="Nome" error={errors.nome}>
          <input {...text('nome')} maxLength={120} />
        </Field>
        <Field label="Descrição" note={`${draft.descricao.length} de 300`} error={errors.descricao}>
          <textarea {...text('descricao')} rows={3} maxLength={300} placeholder="O que você serve ou oferece, em uma ou duas frases" />
        </Field>
      </section>

      <section className="space-y-5">
        <h3 className="text-2xl">Onde fica e como falar</h3>
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <Field label="Praia">
            <select className={inputCls} value={draft.praiaId} onChange={(e) => onChange({ praiaId: e.target.value })}>
              <option value="">Outra região</option>
              {beaches.map((b) => <option key={b.dbId} value={b.dbId}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Endereço ou referência" error={errors.endereco}>
            <input {...text('endereco')} maxLength={200} placeholder="Posto 1, em frente ao palco" />
          </Field>
          <Field label="WhatsApp" error={errors.whatsapp}>
            <input {...text('whatsapp')} type="tel" inputMode="tel" placeholder="(22) 99876-5432" />
          </Field>
          <Field label="Instagram" error={errors.instagram}>
            <input {...text('instagram')} autoCapitalize="none" placeholder="@seunegocio" />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h3 className="text-2xl">Para o cliente se programar</h3>
        <Field label="Horário" error={errors.horario}>
          <input {...text('horario')} placeholder="Todos os dias, 9h às 18h" maxLength={200} />
        </Field>
        <Choice label="Faixa de preço" value={draft.faixaPreco} options={PRICES} onChange={(faixaPreco) => onChange({ faixaPreco })} />
        <AmenityPicker category={draft.categoria} value={draft.comodidades} onChange={(comodidades) => onChange({ comodidades })} />
      </section>
      <button type="submit" className="hidden" />
    </form>
  );
};

export const DeleteBusiness: React.FC<{ biz: BusinessDetails; onDeleted: () => void }> = ({ biz, onDeleted }) => {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === biz.nome.trim().toLowerCase();

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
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

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-10 flex min-h-11 cursor-pointer items-center gap-2 font-bold text-telha underline-offset-4 hover:underline">
        <Trash2 className="h-5 w-5" /> Excluir este estabelecimento
      </button>
    );
  }

  return (
    <form onSubmit={remove} className="mt-10 space-y-4 rounded-2xl bg-telha-clara p-4 sm:p-5">
      <p className="text-telha">
        Isso apaga o estabelecimento do site e também as fotos, o cardápio, as promoções e as avaliações. Não dá para desfazer.
        Para confirmar, digite o nome: <strong>{biz.nome}</strong>
      </p>
      {error && <Notice kind="error">{error}</Notice>}
      <input className={inputCls} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={biz.nome} aria-label="Digite o nome para confirmar" autoFocus />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={!matches || busy} className="botao botao--perigo botao--menor">
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} Excluir definitivamente
        </button>
        <button type="button" disabled={busy} className={btnGhost} onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </form>
  );
};
