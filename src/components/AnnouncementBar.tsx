import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WSL_NEXT_EVENT } from '../lib/wsl';

interface AnnouncementBarProps {
  onOpenMerchantModal: () => void;
}

const STORAGE_KEY = 'saquaon:aviso-fechado';

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({ onOpenMerchantModal }) => {
  const [closed, setClosed] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [index, setIndex] = useState(0);

  const messages: { text: string; action: string; onClick?: () => void; href?: string }[] = [
    { text: 'Tem um negócio em Saquarema? Cadastre grátis.', action: 'Cadastrar', onClick: onOpenMerchantModal },
    { text: 'Veja ondas, vento e maré antes de sair de casa.', action: 'Ver o mar', href: '#/mar' },
    { text: `Próxima etapa da WSL aqui: ${WSL_NEXT_EVENT.period}.`, action: 'Ver eventos', href: '#/eventos' },
  ];

  useEffect(() => {
    if (closed) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % 3), 6000);
    return () => window.clearInterval(id);
  }, [closed]);

  if (closed) return null;

  const close = () => {
    setClosed(true);
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {}
  };

  const action = '-my-2.5 inline-block cursor-pointer py-2.5 font-bold underline decoration-sol decoration-2 underline-offset-4 hover:text-sol';

  return (
    <div className="sobre-mar relative bg-mar-fundo px-14 py-2 text-center text-sm text-white" role="region" aria-label="Avisos">
      <div className="grid items-center">
        {messages.map((m, i) => (
          <p
            key={m.action}
            className={`col-start-1 row-start-1 ${i === index ? 'aviso-entra' : 'invisible'}`}
          >
            {m.text}{' '}
            {m.href ? (
              <a href={m.href} className={action}>{m.action}</a>
            ) : (
              <button type="button" onClick={m.onClick} className={action}>{m.action}</button>
            )}
          </p>
        ))}
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Fechar aviso"
        className="absolute top-1/2 right-2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl hover:bg-white/15"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
};
