import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  large?: boolean;
  fullMobile?: boolean;
  keepOpen?: boolean;
  aside?: React.ReactNode;
}

let openCount = 0;
let savedOverflow = '';
let nextId = 0;
const stack: number[] = [];

const lockScroll = () => {
  if (openCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openCount += 1;
};

const unlockScroll = () => {
  openCount = Math.max(0, openCount - 1);
  if (openCount === 0) document.body.style.overflow = savedOverflow;
};

export const Modal: React.FC<ModalProps> = ({ open, title, subtitle, onClose, children, wide, large, fullMobile, keepOpen, aside }) => {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const id = ++nextId;
    stack.push(id);
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = stack.indexOf(id);
      if (i !== -1) stack.splice(i, 1);
      unlockScroll();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#06283d]/75 sm:items-center sm:p-4"
      onMouseDown={(e) => !keepOpen && e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex w-full overflow-hidden bg-papel text-tinta ${large ? 'sm:h-[50rem] sm:max-w-5xl' : wide || aside ? 'sm:h-auto sm:max-w-3xl' : 'sm:h-auto sm:max-w-xl'} ${fullMobile ? 'h-[100dvh] max-h-[100dvh]' : 'max-h-[92dvh] rounded-t-2xl'} sm:max-h-[92dvh] sm:rounded-2xl`}
      >
        {aside && <div className="relative hidden w-[38%] shrink-0 md:block">{aside}</div>}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-start justify-between gap-4 pt-5 pr-3 pb-4 pl-5 sm:pt-6 sm:pr-4 sm:pl-7">
            <div className="min-w-0">
              <h2 className="line-clamp-3 pb-0.5 text-[1.75rem] sm:text-[2.125rem]">{title}</h2>
              {subtitle && <p className="mt-1 line-clamp-3 text-suave">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-areia-clara">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pt-1 pb-6 sm:px-7 sm:pb-7">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const inputCls = 'campo';
export const btnPrimary = 'botao botao--mar botao--menor';
export const btnGhost = 'botao botao--linha botao--menor';
export const btnDanger = 'botao botao--linha botao--menor text-telha';

export const Pill: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`min-h-11 shrink-0 cursor-pointer rounded-xl px-4 font-bold whitespace-nowrap transition-colors ${
      active ? 'bg-mar text-white' : 'bg-areia-clara hover:bg-areia'
    }`}
  >
    {children}
  </button>
);

export const Loading: React.FC<{ children?: React.ReactNode }> = ({ children = 'Carregando...' }) => (
  <p className="flex items-center gap-2 text-suave"><Loader2 className="h-5 w-5 animate-spin" /> {children}</p>
);

export const Field: React.FC<{ label: string; hint?: string; error?: string; children: React.ReactNode }> = ({
  label,
  hint,
  error,
  children,
}) => (
  <label className="block">
    <span className="mb-1.5 block font-bold">{label}</span>
    {children}
    {hint && !error && <span className="mt-1.5 block text-sm text-suave">{hint}</span>}
    {error && <span className="mt-1.5 block text-sm text-telha">{error}</span>}
  </label>
);

export const Tabs: React.FC<{
  tabs: { id: string; label: string; badge?: number }[];
  active: string;
  onChange: (id: string) => void;
  sticky?: boolean;
}> = ({ tabs, active, onChange, sticky }) => (
  <div
    role="tablist"
    className={`no-scrollbar flex gap-1 overflow-x-auto border-b border-linha bg-papel ${
      sticky ? 'sticky -top-1 z-10 -mx-5 -mt-1 mb-6 px-5 pt-1 sm:-mx-7 sm:px-7' : 'mb-5'
    }`}
  >
    {tabs.map((t) => (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={active === t.id}
        onClick={() => onChange(t.id)}
        className={`min-h-12 cursor-pointer border-b-4 px-3.5 font-bold whitespace-nowrap transition-colors -outline-offset-3! ${
          active === t.id ? 'border-elo text-elo' : 'border-transparent text-suave hover:text-tinta'
        }`}
      >
        {t.label}
        {t.badge ? (
          <span className="ml-2 inline-block min-w-6 rounded-lg bg-[#c0331a] px-1.5 text-center text-sm leading-6 text-white">{t.badge}</span>
        ) : null}
      </button>
    ))}
  </div>
);

export const Notice: React.FC<{ kind: 'error' | 'ok'; children: React.ReactNode }> = ({ kind, children }) => (
  <p
    role={kind === 'error' ? 'alert' : 'status'}
    className={`mb-4 rounded-xl px-4 py-3 ${kind === 'error' ? 'bg-telha-clara text-telha' : 'bg-verde-claro text-verde'}`}
  >
    {children}
  </p>
);
