import React from 'react';
import { CATEGORIES } from '../lib/categories';
import { Umbrella } from './Umbrella';

interface HomeMerchantBandProps {
  onOpenMerchantModal: () => void;
}

export const HomeMerchantBand: React.FC<HomeMerchantBandProps> = ({ onOpenMerchantModal }) => {
  const row = [CATEGORIES[1], CATEGORIES[0], CATEGORIES[3], null, CATEGORIES[4], CATEGORIES[2]];
  return (
    <section className="pb-[clamp(64px,8vw,120px)]">
      <ul className="lado flex justify-center gap-[clamp(6px,2vw,34px)]" aria-hidden="true">
        {row.map((c, i) => (
          <li key={i} className={`w-[190px] min-w-0 ${c ? '' : 'text-elo'} ${i === 0 || i === 5 ? 'max-md:hidden' : ''}`}>
            <Umbrella color={c?.color} turn={c?.turn} />
          </li>
        ))}
      </ul>
      <div className="lado mt-10 flex flex-col items-center text-center">
        <h2 className="titulo">Falta o seu guarda-sol</h2>
        <p className="mt-4 max-w-[34em] text-lg">
          Cadastre seu quiosque, pousada ou restaurante e seja encontrado por quem está na praia agora.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <button type="button" onClick={onOpenMerchantModal} className="botao botao--mar">
            Cadastrar meu negócio
          </button>
          <a href="#/comerciantes" className="elo text-elo">
            Ver planos
          </a>
        </div>
      </div>
    </section>
  );
};
