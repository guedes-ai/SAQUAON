import React from 'react';
import { useData } from '../context/DataContext';
import { formatDateRangeShort, todayISO } from '../lib/format';
import { WSL_NEXT_EVENT } from '../lib/wsl';
import { Photo } from './Photo';
import { WslCountdown } from './WslCountdown';

export const HomeAgenda: React.FC = () => {
  const { events } = useData();
  const today = todayISO();
  const next = events.filter((e) => e.endDate >= today && !/wsl/i.test(e.title)).slice(0, 2);

  return (
    <section className="agenda grid lg:grid-cols-[1.45fr_1fr]">
      <div className="lado secao lg:pr-12">
        <h2 className="titulo">Na agenda</h2>
        <ul className="mt-10 grid gap-11">
          {next.map((e) => (
            <li key={e.id}>
              <p className="data-grande">{formatDateRangeShort(e.startDate, e.endDate)}</p>
              <p className="mt-3 max-w-[30em] text-xl leading-snug">
                <strong>{e.title}</strong>
                {e.location && <>. {e.location}</>}
              </p>
            </li>
          ))}
          <li>
            <p className="data-grande">{formatDateRangeShort(WSL_NEXT_EVENT.startsAt.slice(0, 10), WSL_NEXT_EVENT.endsOn)}</p>
            <p className="mt-3 max-w-[30em] text-xl leading-snug">
              <strong>{WSL_NEXT_EVENT.name}</strong>, na {WSL_NEXT_EVENT.place}, em {WSL_NEXT_EVENT.startsAt.slice(0, 4)}.
            </p>
            <WslCountdown />
          </li>
        </ul>
        <a href="#/eventos" className="botao botao--linha mt-11">
          Ver a agenda completa
        </a>
      </div>
      <div className="relative h-80 lg:h-auto">
        <Photo id="surfista" sizes="(max-width: 1023px) 100vw, 41vw" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    </section>
  );
};
