import React from 'react';
import { useData } from '../context/DataContext';
import { formatWave, inCoastOrder, shortBeachName } from '../lib/mar';
import { BeachImage } from './BeachImage';
import { SeaCredit } from './SeaCredit';

interface HomeBeachesProps {
  onSelectBeach: (beachId: string) => void;
}

export const HomeBeaches: React.FC<HomeBeachesProps> = ({ onSelectBeach }) => {
  const { beaches, sea } = useData();

  if (beaches.length === 0) return null;

  return (
    <section>
      <div className="lado items-end justify-between gap-14 pb-8 xl:flex">
        <h2 className="titulo">As praias, na ordem da costa</h2>
        <div className="mt-4 max-w-[27em] flex-[1_1_17em]">
          <p>Da esquerda para a direita, como quem está na areia olhando para o mar.</p>
          {sea && <SeaCredit className="text-xs text-suave" />}
        </div>
      </div>

      <ul className="costa">
        {inCoastOrder(beaches).map((b, i) => {
          const now = sea?.beaches[b.id];
          return (
            <li key={b.id}>
              <button type="button" onClick={() => onSelectBeach(b.id)}>
                <BeachImage
                  beach={b}
                  sizes={i === 0 || now?.lagoon ? '100vw' : '(max-width: 760px) 50vw, 63vw'}
                  decorative
                  className={b.id === 'lagoa' ? 'costa-perto' : ''}
                />
                <div>
                  <h3>{shortBeachName(b)}</h3>
                  {now && <p className="costa-onda">{now.lagoon ? 'Sem ondas' : `Ondas de ${formatWave(now)}`}</p>}
                  <p>{b.subtitle}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
