import React from 'react';
import { Compass, MapPin, Store, Waves } from 'lucide-react';

interface MobileFloatingBarProps {
  onOpenMerchantModal: () => void;
}

export const MobileFloatingBar: React.FC<MobileFloatingBarProps> = ({ onOpenMerchantModal }) => {
  const item = 'flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-sm leading-tight font-bold active:bg-areia-clara';
  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-papel px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] text-tinta min-[1080px]:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        <a href="#radar" className={item}>
          <Waves className="h-6 w-6 text-elo" />
          Mar
        </a>
        <a href="#encontre-sua-praia" className={item}>
          <Compass className="h-6 w-6 text-elo" />
          Achar praia
        </a>
        <a href="#/quiosques" className={item}>
          <MapPin className="h-6 w-6 text-elo" />
          Lugares
        </a>
        <button type="button" onClick={onOpenMerchantModal} className={`${item} bg-sol text-noite active:bg-sol`}>
          <Store className="h-6 w-6" />
          Anunciar
        </button>
      </div>
    </nav>
  );
};
