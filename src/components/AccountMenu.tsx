import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Plus, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../lib/format';
import { MyBusinessList } from './MyBusinessList';

interface AccountMenuProps {
  onOpenMerchantModal: () => void;
  onOpenAppPreview: () => void;
  onEditBusiness?: (id: string) => void;
  onOpenAdmin?: () => void;
}

const TIPO_LABEL: Record<string, string> = {
  turista: 'Turista',
  morador: 'Morador',
  comerciante: 'Comerciante',
  administrador: 'Administrador',
};

export const AccountMenu: React.FC<AccountMenuProps> = ({ onOpenMerchantModal, onOpenAppPreview, onEditBusiness, onOpenAdmin }) => {
  const { user, profile, signOut, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const displayName = profile?.nome ?? user?.email?.split('@')[0] ?? 'Minha conta';

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const item =
    'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left font-semibold transition-colors hover:bg-areia-clara';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Minha conta: ${displayName}`}
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl pr-2 pl-1 font-semibold transition-colors hover:bg-white/15"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white font-bold text-[#004F8A]">{getInitials(displayName)}</span>
        <span className="hidden max-w-[110px] truncate min-[1360px]:inline">{displayName.split(' ')[0]}</span>
        <ChevronDown className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-88 rounded-2xl bg-papel p-3 text-base text-tinta shadow-2xl">
          <div className="border-b border-linha px-3 pt-1 pb-4">
            <p className="truncate font-display text-xl font-bold">{displayName}</p>
            <p className="truncate text-suave">{user.email}</p>
            {profile && <p className="text-suave">{TIPO_LABEL[profile.tipo] ?? profile.tipo}</p>}
          </div>

          <div className="border-b border-linha px-3 py-4">
            <p className="mb-1 font-bold">Meus estabelecimentos</p>
            <MyBusinessList userId={user.id} onEdit={onEditBusiness && ((id) => run(() => onEditBusiness(id))())} />
          </div>

          <div className="pt-2">
            <button type="button" onClick={run(onOpenMerchantModal)} className={item}>
              <Plus className="h-5 w-5" /> Cadastrar novo estabelecimento
            </button>
            <button type="button" onClick={run(onOpenAppPreview)} className={item}>
              <Sun className="h-5 w-5" /> Viver a praia
            </button>
            {isAdmin && onOpenAdmin && (
              <button type="button" onClick={run(onOpenAdmin)} className={item}>
                <ShieldCheck className="h-5 w-5" /> Painel do administrador
              </button>
            )}
            <button type="button" onClick={run(() => void signOut())} className={`${item} text-telha`}>
              <LogOut className="h-5 w-5" /> Sair da conta
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
