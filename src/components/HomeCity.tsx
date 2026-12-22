import React from 'react';
import { Photo } from './Photo';

export const HomeCity: React.FC = () => (
  <section className="sobre-mar relative isolate overflow-hidden bg-[#273E81] text-white">
    <Photo
      id="igreja"
      sizes="125vw"
      className="absolute inset-x-0 bottom-0 -z-10 h-[calc(100%-150px)] w-full object-cover object-[46%_100%] max-md:[mask-image:linear-gradient(transparent,#000_110px)] md:h-full md:w-[124%] md:max-w-none md:object-[0_58%]"
    />
    <div className="lado flex min-h-[650px] flex-col items-start py-[clamp(48px,6vw,88px)] md:min-h-[720px]">
      <h2 className="text-[clamp(2.75rem,5.3vw,5rem)]">Conheça a cidade</h2>
      <p className="mt-5 max-w-[18em] text-[1.3125rem] leading-snug">A história de Saquarema, contada a partir da igreja no alto da praia.</p>
      <a href="#/historia" className="botao mt-7">
        Ver a história
      </a>
    </div>
  </section>
);
