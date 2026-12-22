import React, { useEffect, useRef, useState } from 'react';
import { SaquaOnLogo } from './Logo';
import { AudioPlayerPill } from './AudioPlayerPill';
import { AccountMenu } from './AccountMenu';
import { MyBusinessList } from './MyBusinessList';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useRoute, type RouteId } from '../lib/router';

interface NavbarProps {
  onOpenMerchantModal: () => void;
  onOpenAppPreview: () => void;
  onEditBusiness?: (id: string) => void;
  onOpenAdmin?: () => void;
}

const NAV_LINKS: { label: string; href: string; route: RouteId }[] = [
  { label: 'Mar', href: '#/mar', route: 'mar' },
  { label: 'Quiosques', href: '#/quiosques', route: 'quiosques' },
  { label: 'Eventos', href: '#/eventos', route: 'eventos' },
  { label: 'Comunidade', href: '#/comunidade', route: 'comunidade' },
  { label: 'História', href: '#/historia', route: 'historia' },
  { label: 'Comerciantes', href: '#/comerciantes', route: 'comerciantes' },
];

const OVER_IMAGE: RouteId[] = ['inicio', 'mar', 'historia'];

export const Navbar: React.FC<NavbarProps> = ({ onOpenMerchantModal, onOpenAppPreview, onEditBusiness, onOpenAdmin }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const topMark = useRef<HTMLDivElement>(null);
  const { user, profile, isAdmin, openAuthModal, signOut } = useAuth();
  const route = useRoute();

  useEffect(() => {
    const mark = topMark.current;
    if (!mark) return;
    const seen = new IntersectionObserver(([entry]) => setAtTop(entry.isIntersecting));
    seen.observe(mark);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1080px)');
    const onWide = () => setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [menuOpen]);

  const run = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  const clear = atTop && !menuOpen && OVER_IMAGE.includes(route);

  return (
    <>
      <div ref={topMark} className="h-px -mb-px" aria-hidden="true" />
      <header className={`sobre-mar sticky top-0 z-50 text-white transition-colors duration-200 ${clear ? '' : 'bg-mar'}`}>
        <div className="lado flex h-(--topo) items-center gap-3 min-[1080px]:gap-5">
          <a href="#/" onClick={() => setMenuOpen(false)} className="flex shrink-0 items-center rounded-lg [&_svg]:max-w-none [&_svg]:shrink-0" aria-label="SAQUA ON, página inicial">
            <SaquaOnLogo variant="full" size="md" showTagline={false} inverted />
          </a>

          <nav className="ml-auto hidden items-center gap-[clamp(14px,1.9vw,32px)] min-[1080px]:flex" aria-label="Páginas do site">
            {NAV_LINKS.map((link) => (
              <a
                key={link.route}
                href={link.href}
                aria-current={route === link.route ? 'page' : undefined}
                className={`rounded-md py-2 text-[1rem] font-semibold whitespace-nowrap decoration-[3px] underline-offset-8 hover:underline min-[1280px]:text-base ${
                  route === link.route ? 'underline decoration-sol' : 'decoration-white/60'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center min-[1080px]:ml-0">
            <ThemeToggle />
            <AudioPlayerPill className="max-[359px]:hidden" />
          </div>

          <div className="hidden items-center gap-3 min-[1080px]:flex">
            {user ? (
              <AccountMenu
                onOpenMerchantModal={onOpenMerchantModal}
                onOpenAppPreview={onOpenAppPreview}
                onEditBusiness={onEditBusiness}
                onOpenAdmin={onOpenAdmin}
              />
            ) : (
              <>
                <button type="button" onClick={() => openAuthModal({ view: 'login' })} className="botao botao--linha botao--menor">
                  Entrar
                </button>
                <button type="button" onClick={onOpenAppPreview} className="botao botao--menor max-[1359px]:hidden">
                  Viver a praia
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            className="-mr-2 flex h-11 cursor-pointer items-center rounded-xl px-3 text-lg font-bold hover:bg-white/15 min-[1080px]:hidden"
          >
            {menuOpen ? 'Fechar' : 'Menu'}
          </button>
        </div>

        {menuOpen && (
          <div className="lado absolute inset-x-0 top-full h-[calc(100dvh-var(--topo))] overflow-y-auto overscroll-contain bg-mar pt-2 pb-28 min-[1080px]:hidden">
            <nav className="flex flex-col" aria-label="Páginas do site">
              {[{ label: 'Início', href: '#/', route: 'inicio' as RouteId }, ...NAV_LINKS].map((link) => (
                <a
                  key={link.route}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={route === link.route ? 'page' : undefined}
                  className={`py-2 font-display text-[2.125rem] leading-tight font-bold decoration-4 underline-offset-8 ${
                    route === link.route ? 'underline decoration-sol' : ''
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </nav>

            {user ? (
              <div className="mt-6 rounded-2xl bg-papel p-5 text-tinta">
                <p className="truncate font-display text-2xl font-bold">{profile?.nome ?? user.email}</p>
                <p className="truncate text-suave">{user.email}</p>

                <p className="mt-5 mb-1 font-bold">Meus estabelecimentos</p>
                <MyBusinessList userId={user.id} onEdit={onEditBusiness && ((id) => run(() => onEditBusiness(id))())} />

                <div className="mt-5 grid gap-3">
                  {isAdmin && onOpenAdmin && (
                    <button type="button" onClick={run(onOpenAdmin)} className="botao botao--mar">
                      Painel do administrador
                    </button>
                  )}
                  <button type="button" onClick={run(() => void signOut())} className="botao botao--linha text-telha">
                    Sair da conta
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={run(() => openAuthModal({ view: 'login' }))} className="botao botao--linha">
                  Entrar
                </button>
                <button type="button" onClick={run(() => openAuthModal({ view: 'cadastro' }))} className="botao botao--linha">
                  Criar conta
                </button>
              </div>
            )}

            <div className="mt-3 grid gap-3">
              <button type="button" onClick={run(onOpenAppPreview)} className="botao">
                Viver a praia
              </button>
              <button type="button" onClick={run(onOpenMerchantModal)} className="botao botao--linha">
                Cadastrar meu negócio
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
