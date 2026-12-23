import React, { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { listInWords } from '../lib/format';
import { BIG_SEA_METERS, beachWhere, inCoastOrder, shortBeachName } from '../lib/mar';
import { BeachImage } from './BeachImage';
import { SeaNow } from './SeaNow';
import { Flag } from './Umbrella';

interface BeachRadarProps {
  selectedBeachId?: string;
  onFilterMarketplaceByBeach: (beachName: string) => void;
}

const SAME_AREA = ['itauna', 'vila', 'barrinha'];

export const BeachRadar: React.FC<BeachRadarProps> = ({ selectedBeachId, onFilterMarketplaceByBeach }) => {
  const { beaches, loading, error, sea } = useData();
  const [activeId, setActiveId] = useState<string | undefined>(selectedBeachId);

  useEffect(() => {
    if (selectedBeachId) setActiveId(selectedBeachId);
  }, [selectedBeachId]);

  const activeBeach = beaches.find((b) => b.id === activeId) ?? beaches[0];
  const bigSea = ((activeBeach && sea?.beaches[activeBeach.id]?.waveHeight) ?? 0) >= BIG_SEA_METERS;

  return (
    <>
      <SeaNow
        id="radar"
        beachId={activeBeach?.id ?? 'itauna'}
        where={activeBeach ? beachWhere(activeBeach) : 'em Saquarema'}
        picker={
          <div role="group" aria-label="Escolha a praia" className={`mb-7 flex flex-wrap gap-2 sm:mb-9 ${loading ? 'min-h-26 min-[520px]:min-h-12' : ''}`}>
            {inCoastOrder(beaches).map((beach) => (
              <button
                key={beach.id}
                type="button"
                aria-pressed={activeBeach?.id === beach.id}
                onClick={() => setActiveId(beach.id)}
                className={`min-h-12 cursor-pointer rounded-xl px-4 text-lg font-bold transition-colors sm:px-6 ${
                  activeBeach?.id === beach.id ? 'bg-white text-noite' : 'bg-[#003b69]/60 hover:bg-[#003b69]'
                }`}
              >
                {shortBeachName(beach)}
              </button>
            ))}
          </div>
        }
      >
        <div className="lado grid items-center gap-x-14 gap-y-7 pt-16 text-tinta md:grid-cols-[auto_minmax(0,1fr)] md:pt-22">
          <div className="flex gap-1 sm:gap-3" aria-hidden="true">
            <Flag color="#1C8757" className="w-20 lg:w-28" />
            <Flag color="#FFC524" className="w-20 translate-y-4 lg:w-28" />
            <Flag color="#D5351C" className="w-20 lg:w-28" />
          </div>
          <div>
            <h2 className="titulo">{bigSea ? 'Mar grande. Evite entrar na água.' : 'Antes de entrar, olhe a bandeira.'}</h2>
            <p className="mt-4 max-w-[40em] text-lg">
              A previsão mostra o tamanho das ondas, mas não mostra as correntezas. Quem diz se dá para entrar é o
              guarda-vidas. Emergência:{' '}
              <a href="tel:193" className="elo text-elo">
                193
              </a>
              .
            </p>
          </div>
        </div>
      </SeaNow>

      {activeBeach ? (
        <section className="secao lado grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="na-areia -rotate-1 bg-white p-2 sm:p-3">
            <BeachImage key={activeBeach.id} beach={activeBeach} sizes="(max-width: 1023px) 92vw, 54vw" className="aspect-3/2 w-full object-cover" />
          </div>
          <div>
            <h2 className="titulo">{activeBeach.name}</h2>
            <p className="mt-4 text-xl leading-snug">{activeBeach.subtitle}</p>
            {activeBeach.idealFor.length > 0 && <p className="mt-4">Boa para {listInWords(activeBeach.idealFor).toLowerCase()}.</p>}
            {SAME_AREA.includes(activeBeach.id) && (
              <p className="mt-4 text-suave">
                A previsão vale para uma área de alguns quilômetros: Itaúna, Vila e Barrinha recebem os mesmos números.
              </p>
            )}
            <button type="button" onClick={() => onFilterMarketplaceByBeach(activeBeach.name)} className="botao botao--mar mt-7">
              Ver quiosques nesta praia
            </button>
          </div>
        </section>
      ) : (
        <p className="secao lado text-lg">{loading ? 'Carregando as praias...' : error ?? 'Nenhuma praia cadastrada ainda.'}</p>
      )}
    </>
  );
};
