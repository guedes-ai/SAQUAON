import React from 'react';
import type { PhotoId } from '../lib/fotos';
import { Photo } from './Photo';

const PRINTS: { id: PhotoId; className: string }[] = [
  { id: 'enseada', className: 'col-span-3 row-start-1 aspect-3/2 -rotate-2' },
  { id: 'caminhada', className: 'col-span-2 col-start-4 row-start-1 aspect-3/4 translate-y-6 rotate-3' },
  { id: 'vilatur', className: 'col-span-2 row-start-2 aspect-4/3 -translate-y-2 rotate-2' },
  { id: 'porDoSol', className: 'col-span-3 col-start-3 row-start-2 aspect-3/2 translate-y-3 -rotate-1' },
];

export const HomeCommunity: React.FC = () => (
  <section className="secao overflow-hidden">
    <div className="lado grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
      <div>
        <h2 className="titulo">Dicas e fotos de moradores e turistas</h2>
        <p className="mt-5 max-w-[30em] text-lg">Conte como está a praia, mostre a sua foto e veja o que o pessoal publicou hoje.</p>
        <a href="#/comunidade" className="botao botao--mar mt-7">
          Abrir a comunidade
        </a>
      </div>
      <ul className="grid grid-cols-5 gap-3 pb-8 sm:gap-5" aria-label="Fotos de Saquarema">
        {PRINTS.map((p) => (
          <li key={p.id} className={`na-areia bg-white p-1.5 sm:p-2.5 ${p.className}`}>
            <Photo id={p.id} sizes="(max-width: 1023px) 60vw, 34vw" />
          </li>
        ))}
      </ul>
    </div>
  </section>
);
