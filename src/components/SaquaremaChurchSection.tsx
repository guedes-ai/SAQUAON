import React from 'react';
import { useData } from '../context/DataContext';
import { formatWind, windSide } from '../lib/mar';
import type { PhotoId } from '../lib/fotos';
import { Photo } from './Photo';
import { SeaCredit } from './SeaCredit';

interface SaquaremaChurchSectionProps {
  onSelectBeach: (beachId: string) => void;
}

const VIEWS: { beachId: string; photo: PhotoId; side: string; name: string; action: string }[] = [
  { beachId: 'itauna', photo: 'itauna', side: 'A leste', name: 'Itaúna', action: 'Ver as ondas de Itaúna' },
  { beachId: 'vila', photo: 'vistaVila', side: 'A oeste', name: 'Praia da Vila', action: 'Ver a Praia da Vila' },
];

export const SaquaremaChurchSection: React.FC<SaquaremaChurchSectionProps> = ({ onSelectBeach }) => {
  const { sea } = useData();
  const now = sea?.beaches.itauna;

  return (
    <div id="igreja">
      <section className="sob-topo sobre-mar relative isolate overflow-hidden bg-[#273E81] text-white">
        <Photo
          id="igreja"
          sizes="(max-width: 1023px) 130vw, 100vw"
          eager
          className="absolute inset-x-0 bottom-0 -z-10 h-[62%] w-full object-cover object-[46%_100%] max-lg:[mask-image:linear-gradient(transparent,#000_110px)] lg:h-full lg:object-[30%_12%]"
        />
        <div className="lado flex min-h-[max(660px,min(100dvh,1000px))] flex-col items-start pt-8 pb-16 lg:pt-[9vh] lg:pl-[59%]">
          <h1 className="text-[clamp(2.75rem,5.2vw,5.75rem)]">Igreja de Nossa Senhora de Nazareth</h1>
          <p className="mt-5 text-xl leading-snug">Cartão-postal oficial e patrimônio histórico</p>
          <p className="mt-1">Coordenadas: 22°56&apos;13&quot;S 42°29&apos;33&quot;W</p>
        </div>
      </section>

      <section className="secao lado grid items-center gap-x-14 gap-y-14 md:grid-cols-[1.1fr_1fr] lg:grid-cols-[1.4fr_1fr] lg:gap-x-20">
        <dl className="grid gap-12">
          <div>
            <dt className="data-grande text-tinta!">1630</dt>
            <dd className="mt-5 max-w-[30em] text-xl leading-normal">
              Conta a tradição que pescadores acharam uma imagem da santa no alto deste morro, entre a Praia da Vila e
              Itaúna. Ali nasceu uma capela.
            </dd>
          </div>
          <div>
            <dt className="data-grande text-tinta!">1837</dt>
            <dd className="mt-5 max-w-[30em] text-xl leading-normal">A igreja atual foi inaugurada.</dd>
          </div>
        </dl>
        <div className="na-areia max-w-[520px] rotate-1 bg-white p-2 sm:p-3">
          <Photo id="igrejaDentro" sizes="(max-width: 767px) 92vw, 42vw" className="aspect-4/5 w-full object-cover" />
        </div>
      </section>

      <section>
        <div className="lado grid items-end gap-x-16 gap-y-5 pb-10 lg:grid-cols-[auto_minmax(0,1fr)]">
          <p className="data-grande text-tinta!">35 metros</p>
          <p className="max-w-[36em] text-xl leading-normal lg:pb-1">
            É a altura do morro. Dali dá para ver ao mesmo tempo a formação das ondas nos dois lados: Itaúna e a Barrinha a
            leste, e a Praia da Vila a oeste.
          </p>
        </div>
        <ul className="grid gap-1 md:grid-cols-2">
          {VIEWS.map((v) => (
            <li key={v.beachId} className="group/vista sobre-mar relative isolate overflow-hidden bg-mar text-white">
              <Photo id={v.photo} sizes="(max-width: 767px) 100vw, 50vw" className="absolute inset-0 -z-20 h-full w-full object-cover" />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#06283d]/90 via-[#06283d]/30 to-transparent" />
              <div className="flex min-h-[440px] flex-col items-start justify-end pt-24 pr-6 pb-10 pl-(--lado) md:min-h-[600px] md:group-last/vista:pl-(--margem)">
                <p className="text-lg">{v.side}</p>
                <h2 className="titulo">{v.name}</h2>
                <button type="button" onClick={() => onSelectBeach(v.beachId)} className="botao mt-6">
                  {v.action}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="secao lado grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div>
          <h2 className="titulo-menor">Rosa dos ventos e vento terral</h2>
          <p className="mt-4 max-w-[36em] text-lg">
            Ponto de referência centenário para os marinheiros e surfistas medirem a entrada do vento terral
            (norte/nordeste), que alisa as faces das ondas no Maracanã do Surf.
          </p>
          {now?.windSpeed != null && (
            <>
              <p className="mt-4 text-lg font-bold">
                Agora: {formatWind(now)}, {windSide(now).toLowerCase()}.
              </p>
              <SeaCredit className="text-xs text-suave" />
            </>
          )}
        </div>
        <div>
          <h2 className="titulo-menor">Pôr do sol e pescadores</h2>
          <p className="mt-4 max-w-[36em] text-lg">
            Aos pés da colina fica o tradicional ponto de lançamento dos barcos de pesca artesanal de Saquarema e os
            quiosques de frutos do mar frescos da Praia da Vila.
          </p>
        </div>
      </section>

      <section className="relative isolate -mb-px overflow-hidden bg-[#D79A4E] text-noite">
        <Photo
          id="igrejaTarde"
          sizes="(max-width: 1023px) 150vw, 100vw"
          decorative
          className="absolute bottom-[-10vw] left-1/2 -z-10 aspect-4/3 w-[150vw] max-w-none -translate-x-1/2 object-cover max-lg:[mask-image:linear-gradient(transparent,#000_30%)] lg:bottom-[-12vw] lg:min-h-[calc(100%+12vw)] lg:w-full"
        />
        <div className="lado grid gap-x-16 gap-y-5 pt-[clamp(40px,5vw,76px)] pb-[calc(57.5vw+36px)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:pb-[calc(33vw+56px)]">
          <h2 className="titulo">Onde a fé, a tradição pesqueira e as ondas perfeitas se encontram</h2>
          <div>
            <p className="max-w-[36em] text-lg font-semibold">
              É do pátio gramado da igreja que surfistas profissionais e fotógrafos do mundo todo acompanham o desenhar das
              séries em Itaúna e o espetáculo do pôr do sol na Praia da Vila.
            </p>
            <a href="#radar" className="botao mt-6">
              Ver o mar agora
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
