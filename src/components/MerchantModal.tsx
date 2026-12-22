import React, { useEffect, useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { SaquaOnLogo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import { categoryColor } from '../lib/categories';
import {
  translateDbError,
  validateBusinessName,
  validateInstagram,
  validateOptionalText,
  validateWhatsapp,
  formatWhatsappDisplay,
} from '../lib/validation';
import type { MerchantCategory, PlanCode } from '../types';
import { Loading, Modal, Notice } from './ui/Modal';
import { Umbrella } from './Umbrella';

interface MerchantModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlan?: PlanCode;
}

const CATEGORIAS: { value: MerchantCategory; label: string }[] = [
  { value: 'Quiosque', label: 'Quiosque de Praia' },
  { value: 'Restaurante', label: 'Restaurante / Bar' },
  { value: 'Escola de Surf', label: 'Escola de Surf / Aluguel' },
  { value: 'Pousada', label: 'Pousada / Hotel' },
  { value: 'Ambulante', label: 'Ambulante Credenciado' },
];

const OUTRA_REGIAO = 'outra';

const inputClass = (hasError: boolean) => `campo ${hasError ? 'border-telha!' : ''}`;

export const MerchantModal: React.FC<MerchantModalProps> = ({ isOpen, onClose, defaultPlan = 'pago' }) => {
  const uid = useId();
  const { user, profile, openAuthModal, refreshProfile } = useAuth();
  const { beaches, plans, refreshMerchants } = useData();

  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [beachId, setBeachId] = useState<string>(OUTRA_REGIAO);
  const [category, setCategory] = useState<MerchantCategory>('Quiosque');
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>(defaultPlan);
  const [instagram, setInstagram] = useState('');
  const [endereco, setEndereco] = useState('');
  const [descricao, setDescricao] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ nome: string; plan: PlanCode; phone: string; praia: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setBusinessName('');
    setPhone('');
    setBeachId(beaches.find((b) => b.id === 'itauna')?.dbId ?? beaches[0]?.dbId ?? OUTRA_REGIAO);
    setCategory('Quiosque');
    setSelectedPlan(defaultPlan);
    setInstagram('');
    setEndereco('');
    setDescricao('');
    setErrors({});
    setFormError(null);
    setSubmitting(false);
    setDone(null);
  }, [isOpen, defaultPlan]);

  if (!isOpen) return null;

  const planName = (code: PlanCode) => plans.find((p) => p.id === code)?.name ?? code;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nameRes = validateBusinessName(businessName);
    const phoneRes = validateWhatsapp(phone);
    const igRes = validateInstagram(instagram);
    const addrRes = validateOptionalText(endereco, 200, 'O endereço');
    const descRes = validateOptionalText(descricao, 300, 'A descrição');

    const next: Record<string, string> = {};
    if (nameRes.error) next.nome = nameRes.error;
    if (phoneRes.error) next.phone = phoneRes.error;
    if (igRes.error) next.instagram = igRes.error;
    if (addrRes.error) next.endereco = addrRes.error;
    if (descRes.error) next.descricao = descRes.error;
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await api.criarComerciante({
        usuarioId: user.id,
        nome: nameRes.value,
        categoria: category,
        praiaId: beachId === OUTRA_REGIAO ? null : beachId,
        whatsapp: phoneRes.value,
        instagram: igRes.value || null,
        endereco: addrRes.value || null,
        descricao: descRes.value || null,
        planoSolicitado: selectedPlan,
      });
      await Promise.all([refreshMerchants(), refreshProfile()]);
      setDone({
        nome: nameRes.value,
        plan: selectedPlan,
        phone: formatWhatsappDisplay(phoneRes.value),
        praia: beaches.find((b) => b.dbId === beachId)?.name ?? 'Outra região de Saquarema',
      });
    } catch (err) {
      setFormError(translateDbError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const errorText = (key: string) =>
    errors[key] ? (
      <p id={`${uid}-${key}-erro`} role="alert" className="mt-1.5 text-sm text-telha">
        {errors[key]}
      </p>
    ) : null;
  const described = (key: string) => (errors[key] ? `${uid}-${key}-erro` : undefined);

  return (
    <Modal
      open
      keepOpen
      fullMobile
      onClose={onClose}
      title="Cadastre seu estabelecimento no SAQUA ON"
      subtitle="Conecte seu quiosque, barraca, escola de surf ou pousada a milhares de turistas em Saquarema."
      aside={
        <div className="absolute inset-0 overflow-hidden bg-areia">
          <div className="absolute inset-x-0 top-0 bg-mar px-7 pt-7 pb-6">
            <SaquaOnLogo variant="full" size="md" inverted />
            <p className="mt-3 leading-snug text-white">Credenciamento oficial de comércio</p>
          </div>
          <Umbrella color={categoryColor(category)} turn={0.2} className="absolute top-[38%] left-[18%] w-[118%]" />
          <p className="absolute right-6 bottom-7 left-7 leading-snug font-bold">
            <span className="-mx-2 -my-1 box-decoration-clone rounded-md bg-areia px-2 py-1">
              Cada tipo de lugar tem um guarda-sol de uma cor. Este é o seu.
            </span>
          </p>
        </div>
      }
    >
          {!user ? (
            <div className="space-y-5">
              <p className="text-lg">Entre na sua conta para cadastrar um estabelecimento.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal({ view: 'login' });
                }}
                className="botao botao--mar"
              >
                Entrar
              </button>
            </div>
          ) : done ? (
            <div className="space-y-5">
              <h3 className="text-3xl">Estabelecimento cadastrado!</h3>
              <p className="text-lg">
                Parabéns, <strong>{profile?.nome?.split(' ')[0] ?? 'Parceiro'}</strong>! Seu perfil já está no ar no plano{' '}
                <strong>{planName('gratuito')}</strong>.
                {done.plan !== 'gratuito' && (
                  <>
                    {' '}
                    Nossa equipe comercial entrará em contato pelo WhatsApp <strong>{done.phone}</strong> em até 24h úteis
                    para ativar o plano <strong>{planName(done.plan)}</strong>.
                  </>
                )}
              </p>

              <dl className="divide-y divide-linha border-y border-linha">
                {[
                  ['Comércio', done.nome],
                  ['Praia', done.praia],
                  ['Contato', 'botão de WhatsApp direto ativado no seu perfil'],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[6.5rem_1fr] gap-3 py-3">
                    <dt className="text-suave">{label}</dt>
                    <dd className="font-bold">{value}</dd>
                  </div>
                ))}
              </dl>

              <button
                type="button"
                onClick={onClose}
                className="botao botao--mar w-full"
              >
                Concluir e voltar à navegação
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor={`${uid}-nome`} className="mb-1.5 block font-bold">
                  Nome do estabelecimento ou ponto comercial *
                </label>
                <input
                  id={`${uid}-nome`}
                  type="text"
                  autoFocus
                  maxLength={120}
                  placeholder="Ex: Quiosque Onda Boa, Pousada Mar Azul..."
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  aria-invalid={Boolean(errors.nome)}
                  aria-describedby={described('nome')}
                  className={inputClass(Boolean(errors.nome))}
                />
                {errorText('nome')}
              </div>

              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block font-bold">Responsável</span>
                  <div className="flex min-h-[50px] items-center truncate rounded-xl bg-areia-clara px-4">
                    {profile?.nome ?? user.email}
                  </div>
                  <p className="mt-1.5 text-sm text-suave">É o nome da sua conta.</p>
                </div>

                <div>
                  <label htmlFor={`${uid}-phone`} className="mb-1.5 block font-bold">
                    WhatsApp com DDD *
                  </label>
                  <input
                    id={`${uid}-phone`}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    placeholder="(22) 99876-5432"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={described('phone')}
                    className={inputClass(Boolean(errors.phone))}
                  />
                  {errorText('phone')}
                </div>
              </div>

              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-categoria`} className="mb-1.5 block font-bold">
                    Categoria
                  </label>
                  <select
                    id={`${uid}-categoria`}
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MerchantCategory)}
                    className={inputClass(false)}
                  >
                    {CATEGORIAS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor={`${uid}-praia`} className="mb-1.5 block font-bold">
                    Praia de atuação
                  </label>
                  <select
                    id={`${uid}-praia`}
                    value={beachId}
                    onChange={(e) => setBeachId(e.target.value)}
                    className={inputClass(false)}
                  >
                    {beaches.map((b) => (
                      <option key={b.dbId} value={b.dbId}>
                        {b.name}
                      </option>
                    ))}
                    <option value={OUTRA_REGIAO}>Outra região de Saquarema</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 sm:items-end">
                <div>
                  <label htmlFor={`${uid}-instagram`} className="mb-1.5 block font-bold">
                    Instagram <span className="font-normal text-suave">(opcional)</span>
                  </label>
                  <input
                    id={`${uid}-instagram`}
                    type="text"
                    maxLength={40}
                    placeholder="@seuquiosque"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    aria-invalid={Boolean(errors.instagram)}
                    aria-describedby={described('instagram')}
                    className={inputClass(Boolean(errors.instagram))}
                  />
                  {errorText('instagram')}
                </div>

                <div>
                  <label htmlFor={`${uid}-endereco`} className="mb-1.5 block font-bold">
                    Endereço / referência <span className="font-normal text-suave">(opcional)</span>
                  </label>
                  <input
                    id={`${uid}-endereco`}
                    type="text"
                    maxLength={200}
                    placeholder="Ex: Posto 1, em frente ao palco"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    aria-invalid={Boolean(errors.endereco)}
                    aria-describedby={described('endereco')}
                    className={inputClass(Boolean(errors.endereco))}
                  />
                  {errorText('endereco')}
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-descricao`} className="mb-1.5 block font-bold">
                  O que você oferece? <span className="font-normal text-suave">(opcional)</span>
                </label>
                <input
                  id={`${uid}-descricao`}
                  type="text"
                  maxLength={300}
                  placeholder="Ex: Peixe frito na hora e caipirinhas"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  aria-invalid={Boolean(errors.descricao)}
                  aria-describedby={described('descricao')}
                  className={inputClass(Boolean(errors.descricao))}
                />
                {errorText('descricao')}
              </div>

              <div>
                <span className="mb-1.5 block font-bold">Plano escolhido</span>
                {plans.length === 0 ? (
                  <Loading>Carregando planos...</Loading>
                ) : (
                  <div role="radiogroup" aria-label="Plano" className="grid gap-2">
                    {plans.map((p) => {
                      const isSelected = selectedPlan === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setSelectedPlan(p.id)}
                          className={`flex min-h-13 cursor-pointer items-center justify-between gap-4 rounded-xl px-4 text-left transition-colors ${
                            isSelected ? 'bg-mar text-white' : 'bg-areia-clara hover:bg-areia'
                          }`}
                        >
                          <span className="font-bold">{p.name}</span>
                          <span className="shrink-0">{p.price === '0' ? 'Grátis' : `R$ ${p.price}/mês`}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {selectedPlan !== 'gratuito' && (
                  <p className="mt-2 text-sm text-suave">
                    Seu perfil entra no ar já no plano gratuito; a equipe ativa o plano escolhido após o contato.
                  </p>
                )}
              </div>

              <p className="text-sm text-suave">Em conformidade com a LGPD e regulamentação turística de Saquarema.</p>

              {formError && <Notice kind="error">{formError}</Notice>}

              <button
                type="submit"
                disabled={submitting || plans.length === 0}
                className="botao botao--mar w-full"
              >
                {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
                {submitting ? 'Enviando...' : 'Enviar cadastro'}
              </button>
            </form>
          )}
    </Modal>
  );
};
