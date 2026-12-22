import React, { useEffect, useId, useState } from 'react';
import { Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { SaquaOnLogo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { checkPasswordRules, validateEmail, validateNewPassword, validatePersonName } from '../lib/validation';
import type { SignupType } from '../types';
import { Captcha, CAPTCHA_ENABLED } from './Captcha';
import { Photo } from './Photo';
import { Modal, Notice } from './ui/Modal';
import { BeachThingDrawing, Umbrella } from './Umbrella';

type ConfirmKind = 'signup' | 'reset' | 'newpass';

const TIPOS: { id: SignupType; titulo: string; descricao: string; desenho: React.ReactNode }[] = [
  { id: 'turista', titulo: 'Turista', descricao: 'Vim aproveitar as praias', desenho: <BeachThingDrawing thing="boia" /> },
  { id: 'morador', titulo: 'Morador', descricao: 'Moro em Saquarema', desenho: <BeachThingDrawing thing="prancha" rotation={38} /> },
  { id: 'comerciante', titulo: 'Comerciante', descricao: 'Tenho um negócio local', desenho: <Umbrella color="#FFC524" turn={0.2} /> },
];

const inputClass = (hasError: boolean) => `campo ${hasError ? 'border-telha!' : ''}`;

export const AuthModal: React.FC = () => {
  const uid = useId();
  const { modal, closeAuthModal, setAuthView, signIn, signUp, sendPasswordReset, updatePassword } = useAuth();
  const { open, view, tipo: initialTipo, notice } = modal;

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [tipo, setTipo] = useState<SignupType>(initialTipo);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmKind, setConfirmKind] = useState<ConfirmKind>('signup');
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  const needCaptcha = (): boolean => {
    if (CAPTCHA_ENABLED && !captchaToken) {
      setFormError('Conclua a verificação de segurança antes de continuar.');
      return true;
    }
    return false;
  };
  const usedCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaReset((n) => n + 1);
  };

  useEffect(() => {
    if (!open) return;
    setNome('');
    setEmail('');
    setSenha('');
    setConfirmar('');
    setTipo(initialTipo);
    setErrors({});
    setFormError(null);
    setShowPassword(false);
    setSubmitting(false);
  }, [open]);

  useEffect(() => {
    setErrors({});
    setFormError(null);
    setSenha('');
    setConfirmar('');
    setShowPassword(false);
  }, [view]);

  if (!open) return null;

  const fail = (next: Record<string, string>) => {
    setErrors(next);
    setFormError(null);
    return Object.keys(next).length > 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRes = validateEmail(email);
    const next: Record<string, string> = {};
    if (emailRes.error) next.email = emailRes.error;
    if (!senha) next.senha = 'Informe sua senha.';
    if (fail(next)) return;
    if (needCaptcha()) return;

    setSubmitting(true);
    const res = await signIn(emailRes.value, senha, captchaToken ?? undefined);
    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
      usedCaptcha();
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const nomeRes = validatePersonName(nome);
    const emailRes = validateEmail(email);
    const next: Record<string, string> = {};
    if (nomeRes.error) next.nome = nomeRes.error;
    if (emailRes.error) next.email = emailRes.error;
    const senhaErro = validateNewPassword(senha);
    if (senhaErro) next.senha = senhaErro;
    if (!next.senha && confirmar !== senha) next.confirmar = 'As senhas não são iguais.';
    if (!TIPOS.some((t) => t.id === tipo)) next.tipo = 'Escolha como você vai usar o SAQUA ON.';
    if (fail(next)) return;
    if (needCaptcha()) return;

    setSubmitting(true);
    const res = await signUp({ nome: nomeRes.value, email: emailRes.value, senha, tipo, captchaToken: captchaToken ?? undefined });
    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
      usedCaptcha();
    } else if (res.needsConfirmation) {
      setConfirmKind('signup');
      setAuthView('confirmacao');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRes = validateEmail(email);
    if (fail(emailRes.error ? { email: emailRes.error } : {})) return;
    if (needCaptcha()) return;

    setSubmitting(true);
    const res = await sendPasswordReset(emailRes.value, captchaToken ?? undefined);
    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
      usedCaptcha();
    } else {
      setConfirmKind('reset');
      setAuthView('confirmacao');
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    const senhaErro = validateNewPassword(senha);
    if (senhaErro) next.senha = senhaErro;
    if (!next.senha && confirmar !== senha) next.confirmar = 'As senhas não são iguais.';
    if (fail(next)) return;

    setSubmitting(true);
    const res = await updatePassword(senha);
    setSubmitting(false);
    if (res.error) {
      setFormError(res.error);
    } else {
      setConfirmKind('newpass');
      setAuthView('confirmacao');
    }
  };

  const titles: Record<typeof view, { title: string; subtitle: string }> = {
    login: {
      title: 'Entrar no SAQUA ON',
      subtitle: 'Acesse sua conta para avaliar locais e cadastrar seu negócio.',
    },
    cadastro: {
      title: 'Criar minha conta',
      subtitle: 'Leva menos de 1 minuto. Sem cartão de crédito.',
    },
    esqueci: {
      title: 'Esqueci minha senha',
      subtitle: 'Informe seu e-mail e enviaremos um link para criar uma nova senha.',
    },
    recuperar: {
      title: 'Criar nova senha',
      subtitle: 'Escolha uma senha nova para a sua conta.',
    },
    confirmacao: {
      title: confirmKind === 'newpass' ? 'Senha atualizada' : 'Verifique seu e-mail',
      subtitle: '',
    },
  };
  const head = titles[view];

  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`${uid}-${key}-erro`} className="mt-1.5 text-sm text-telha" role="alert">
        {errors[key]}
      </p>
    ) : null;

  const describedBy = (key: string) => (errors[key] ? `${uid}-${key}-erro` : undefined);

  const passwordInput = (
    key: 'senha' | 'confirmar',
    label: string,
    value: string,
    onChange: (v: string) => void,
    autoComplete: 'current-password' | 'new-password',
    autoFocus = false
  ) => (
    <div>
      <label htmlFor={`${uid}-${key}`} className="mb-1.5 block font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={`${uid}-${key}`}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          maxLength={72}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={describedBy(key)}
          className={`${inputClass(Boolean(errors[key]))} pr-14`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-suave hover:text-tinta"
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {fieldError(key)}
    </div>
  );

  const emailInput = (autoFocus = false) => (
    <div>
      <label htmlFor={`${uid}-email`} className="mb-1.5 block font-bold">
        E-mail
      </label>
      <input
        id={`${uid}-email`}
        type="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        autoFocus={autoFocus}
        maxLength={254}
        placeholder="seuemail@exemplo.com"
        aria-invalid={Boolean(errors.email)}
        aria-describedby={describedBy('email')}
        className={inputClass(Boolean(errors.email))}
      />
      {fieldError('email')}
    </div>
  );

  const passwordChecklist = (
    <ul className="mt-2.5 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2" aria-label="Requisitos da senha">
      {checkPasswordRules(senha).map((rule) => (
        <li key={rule.id} className={`flex items-start gap-1.5 ${rule.ok ? 'font-bold text-verde' : 'text-suave'}`}>
          <Check className={`mt-0.5 h-4 w-4 shrink-0 ${rule.ok ? '' : 'opacity-40'}`} strokeWidth={3} />
          {rule.label}
        </li>
      ))}
    </ul>
  );

  const submitButton = (label: string) => (
    <button type="submit" disabled={submitting} className="botao botao--mar w-full">
      {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
      {submitting ? 'Aguarde...' : label}
    </button>
  );

  const formErrorBox = formError ? <Notice kind="error">{formError}</Notice> : null;

  const switchLink = (text: string, linkLabel: string, target: typeof view) => (
    <p className="pt-1 text-center">
      {text}{' '}
      <button
        type="button"
        onClick={() => setAuthView(target)}
        className="elo min-h-11 cursor-pointer text-elo"
      >
        {linkLabel}
      </button>
    </p>
  );

  return (
    <Modal
      open
      keepOpen
      onClose={closeAuthModal}
      title={head.title}
      subtitle={head.subtitle}
      aside={
        <div className="absolute inset-0 bg-mar">
          <Photo id="surfista" sizes="300px" decorative className="absolute inset-0 h-full w-full object-cover object-[35%_60%]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-[#06283d]/70 to-transparent" />
          <div className="absolute top-7 left-7">
            <SaquaOnLogo variant="full" size="md" inverted />
          </div>
        </div>
      }
    >
          {notice && <p role="status" className="mb-4 rounded-xl bg-sol px-4 py-3 font-bold text-noite">{notice}</p>}

          {view === 'login' && (
            <form onSubmit={handleLogin} noValidate className="space-y-4">
              {emailInput(true)}
              {passwordInput('senha', 'Senha', senha, setSenha, 'current-password')}
              <div className="-mt-3 text-right">
                <button type="button" onClick={() => setAuthView('esqueci')} className="elo min-h-11 cursor-pointer text-elo">
                  Esqueci minha senha
                </button>
              </div>
              <Captcha key="login" onToken={setCaptchaToken} resetKey={captchaReset} />
              {formErrorBox}
              {submitButton('Entrar')}
              {switchLink('Ainda não tem conta?', 'Criar conta grátis', 'cadastro')}
            </form>
          )}

          {view === 'cadastro' && (
            <form onSubmit={handleSignup} noValidate className="space-y-4">
              <div>
                <label htmlFor={`${uid}-nome`} className="mb-1.5 block font-bold">
                  Seu nome
                </label>
                <input
                  id={`${uid}-nome`}
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  autoComplete="name"
                  autoFocus
                  maxLength={80}
                  placeholder="Como quer ser chamado?"
                  aria-invalid={Boolean(errors.nome)}
                  aria-describedby={describedBy('nome')}
                  className={inputClass(Boolean(errors.nome))}
                />
                {fieldError('nome')}
              </div>

              {emailInput()}

              <div>
                <span className="mb-1.5 block font-bold" id={`${uid}-tipo-label`}>
                  Como você vai usar o SAQUA ON?
                </span>
                <div role="radiogroup" aria-labelledby={`${uid}-tipo-label`} className="grid grid-cols-3 gap-2">
                  {TIPOS.map((t) => {
                    const selected = tipo === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setTipo(t.id)}
                        className={`flex cursor-pointer flex-col items-center rounded-xl px-1.5 pt-2.5 pb-3 text-center transition-colors ${
                          selected ? 'bg-mar text-white' : 'bg-areia-clara hover:bg-areia'
                        }`}
                      >
                        <span className="mb-1.5 w-12">{t.desenho}</span>
                        <span className="block font-bold">{t.titulo}</span>
                        <span className={`block text-sm leading-tight ${selected ? '' : 'text-suave'}`}>{t.descricao}</span>
                      </button>
                    );
                  })}
                </div>
                {fieldError('tipo')}
              </div>

              <div>
                {passwordInput('senha', 'Crie uma senha', senha, setSenha, 'new-password')}
                {passwordChecklist}
              </div>
              {passwordInput('confirmar', 'Repita a senha', confirmar, setConfirmar, 'new-password')}

              <p className="text-sm text-suave">Usamos seus dados só para criar e proteger sua conta, de acordo com a LGPD.</p>

              <Captcha key="cadastro" onToken={setCaptchaToken} resetKey={captchaReset} />
              {formErrorBox}
              {submitButton('Criar minha conta')}
              {switchLink('Já tem conta?', 'Entrar', 'login')}
            </form>
          )}

          {view === 'esqueci' && (
            <form onSubmit={handleForgot} noValidate className="space-y-4">
              {emailInput(true)}
              <Captcha key="esqueci" onToken={setCaptchaToken} resetKey={captchaReset} />
              {formErrorBox}
              {submitButton('Enviar link de recuperação')}
              {switchLink('Lembrou a senha?', 'Voltar para entrar', 'login')}
            </form>
          )}

          {view === 'recuperar' && (
            <form onSubmit={handleRecover} noValidate className="space-y-4">
              <div>
                {passwordInput('senha', 'Nova senha', senha, setSenha, 'new-password', true)}
                {passwordChecklist}
              </div>
              {passwordInput('confirmar', 'Repita a nova senha', confirmar, setConfirmar, 'new-password')}
              {formErrorBox}
              {submitButton('Salvar nova senha')}
            </form>
          )}

          {view === 'confirmacao' && (
            <div className="space-y-6">
              {confirmKind === 'signup' && (
                <p className="text-lg">
                  Enviamos um link de confirmação para <strong className="break-words">{email.trim().toLowerCase()}</strong>.
                  Abra o e-mail e clique no link para ativar sua conta. Não chegou? Olhe a caixa de spam. Se você já tinha
                  cadastro com esse e-mail, é só entrar normalmente.
                </p>
              )}
              {confirmKind === 'reset' && (
                <p className="text-lg">
                  Se <strong className="break-words">{email.trim().toLowerCase()}</strong> estiver cadastrado, você vai
                  receber um link para criar uma nova senha. Confira também a caixa de spam.
                </p>
              )}
              {confirmKind === 'newpass' && (
                <p className="text-lg">
                  Tudo certo! Sua senha foi alterada e você já está conectado.
                </p>
              )}

              <button
                type="button"
                onClick={confirmKind === 'newpass' ? closeAuthModal : () => setAuthView('login')}
                className="botao botao--mar w-full"
              >
                {confirmKind === 'newpass' ? 'Concluir' : 'Ir para o login'}
              </button>
            </div>
          )}
    </Modal>
  );
};
