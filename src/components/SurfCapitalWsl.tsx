import React from 'react';
import { useData } from '../context/DataContext';
import { formatDateRange, formatDateRangeShort, todayISO } from '../lib/format';
import { isStockPhoto, sized } from '../lib/images';
import { WSL_NEXT_EVENT } from '../lib/wsl';
import type { LocalEvent } from '../types';
import { Photo } from './Photo';
import { WslCountdown } from './WslCountdown';

interface SurfCapitalWslProps {
  onOpenAppPreview: () => void;
}

const fullDate = (event: LocalEvent) => formatDateRange(event.startDate, event.endDate, true);

const UpcomingEvent: React.FC<{ event: LocalEvent; today: string }> = ({ event, today }) => {
  const year = event.startDate.slice(0, 4);
  return (
    <li className="grid items-start gap-x-14 gap-y-7 border-t-2 border-tinta/80 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        {event.startDate <= today && <p className="mb-3 text-xl font-bold">Acontecendo agora</p>}
        <p className="data-grande" aria-label={fullDate(event)}>
          {formatDateRangeShort(event.startDate, event.endDate)}
        </p>
        <h2 className="titulo-menor mt-5 max-w-[20em]">{event.title}</h2>
        <p className="mt-3 text-xl leading-snug font-semibold">
          {[event.location, event.time, year === today.slice(0, 4) ? '' : `em ${year}`].filter(Boolean).join(', ')}
        </p>
        {event.description && <p className="mt-3 max-w-[42em] text-lg">{event.description}</p>}
        {event.link && (
          <a href={event.link} target="_blank" rel="noreferrer" aria-label={`Saiba mais sobre ${event.title}`} className="botao botao--linha mt-6">
            Saiba mais
          </a>
        )}
      </div>
      {event.image && (
        <figure className="na-areia relative rotate-1 bg-white p-2">
          <img src={sized(event.image, 900)} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-3/2 w-full object-cover" />
          {isStockPhoto(event.image) && <figcaption className="legenda-foto absolute bottom-4 left-4">Imagem ilustrativa</figcaption>}
        </figure>
      )}
    </li>
  );
};

export const SurfCapitalWsl: React.FC<SurfCapitalWslProps> = ({ onOpenAppPreview }) => {
  const { events, loading, error } = useData();

  const today = todayISO();
  const upcoming = events.filter((e) => e.endDate >= today);
  const past = events.filter((e) => e.endDate < today).reverse();

  return (
    <section id="eventos" className="scroll-mt-20">
      <div className="agenda">
        <div className="lado pt-[clamp(36px,4.5vw,68px)] pb-[clamp(56px,7vw,104px)]">
          <h1 className="titulo">Agenda de Saquarema</h1>
          <p className="mt-3 text-lg">Surf, música e festas na capital nacional do surf.</p>

          {upcoming.length > 0 ? (
            <ul className="mt-10 grid gap-14">
              {upcoming.map((event) => (
                <UpcomingEvent key={event.id} event={event} today={today} />
              ))}
            </ul>
          ) : (
            <p className={`mt-10 border-t-2 border-tinta/80 pt-8 text-xl ${loading ? 'min-h-80' : ''}`}>
              {loading ? 'Carregando eventos...' : error ?? 'Nenhum evento marcado por enquanto.'}
            </p>
          )}
        </div>
      </div>

      <div className="sobre-mar relative isolate overflow-hidden bg-mar text-white">
        <Photo id="itauna" sizes="100vw" decorative className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-[#06283d]/95 via-[#06283d]/65 to-transparent" />
        <div className="lado grid items-end gap-x-16 gap-y-8 pt-[clamp(220px,24vw,360px)] pb-[clamp(48px,5vw,80px)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <p className="data-grande text-white!" aria-label={WSL_NEXT_EVENT.period}>
              {formatDateRangeShort(WSL_NEXT_EVENT.startsAt.slice(0, 10), WSL_NEXT_EVENT.endsOn)}
            </p>
            <h2 className="titulo-menor mt-5">{WSL_NEXT_EVENT.name}</h2>
            <p className="mt-3 max-w-[32em] text-lg">
              Em {WSL_NEXT_EVENT.startsAt.slice(0, 4)}, na {WSL_NEXT_EVENT.place}. Os melhores surfistas do mundo no Maracanã do Surf.
            </p>
          </div>
          <div>
            <WslCountdown />
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
              <button type="button" onClick={onOpenAppPreview} className="botao">
                Receber alertas do evento
              </button>
              <a href={WSL_NEXT_EVENT.link} target="_blank" rel="noreferrer" className="elo inline-flex min-h-11 items-center">
                Ver no site da WSL
              </a>
            </div>
          </div>
        </div>
      </div>

      {past.length > 0 && (
        <div className="lado secao">
          <h2 className="titulo">Já aconteceu</h2>
          <ul className="mt-8 divide-y divide-linha border-y border-linha">
            {past.map((event) => (
              <li key={event.id} className="grid gap-x-8 gap-y-1 py-5 md:grid-cols-[16rem_1.2fr_1fr] md:items-baseline">
                <span className="text-suave">{fullDate(event)}</span>
                <span className="font-display text-2xl leading-tight font-bold tracking-tight">{event.title}</span>
                <span className="text-suave">{event.location}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
