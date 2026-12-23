import React from 'react';
import { Heart, MessageCircle, Navigation, ShieldCheck, Star } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { categoryMenu } from '../lib/categories';
import { sized } from '../lib/images';
import { directionsUrl, whatsAppUrl } from '../lib/links';
import { formatDecimal } from '../lib/mar';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { trackEvent } from '../lib/tracking';
import { PlanBadge } from './PlanBadge';

interface PlaceCardProps {
  merchant: KioskMerchant;
  href: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

const iconButton =
  'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-elo shadow-[inset_0_0_0_2px_currentColor] transition-colors hover:bg-elo/10';

export const PlaceCard: React.FC<PlaceCardProps> = ({ merchant: m, href, isFavorite, onToggleFavorite }) => (
  <article className="grid h-full grid-rows-[auto_1fr_auto] gap-y-5 @min-[520px]:grid-cols-[minmax(0,9fr)_minmax(0,11fr)] @min-[520px]:grid-rows-[1fr_auto] @min-[520px]:gap-x-6 @min-[520px]:gap-y-4">
    <div className="na-areia relative aspect-16/10 bg-white @min-[520px]:row-span-2 @min-[520px]:aspect-auto @min-[520px]:min-h-64">
      <img
        src={sized(m.image, 800) || FALLBACK_IMAGE}
        decoding="async"
        alt=""
        className="absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <a href={href} aria-label={`Ver fotos, preços e promoções de ${m.name}`} className="absolute inset-0" />
      <PlanBadge plan={m.plan} className="pointer-events-none absolute bottom-3.5 left-3.5" />
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Tirar ${m.name} dos favoritos` : `Favoritar ${m.name}`}
        title={isFavorite ? 'Tirar dos favoritos' : 'Favoritar'}
        className="absolute top-3.5 right-3.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-[#06283d]/75 text-white transition-colors hover:bg-[#06283d]"
      >
        <Heart className={`h-5 w-5 ${isFavorite ? 'fill-sol text-sol' : ''}`} />
      </button>
    </div>

    <div className="flex min-w-0 flex-col items-start">
      <h2 className="text-[1.5625rem] @min-[700px]:text-[1.875rem]">
        <a href={href} className="hover:underline hover:decoration-2 hover:underline-offset-4">
          {m.name.replace(/ ?\S+$/, '')}{' '}
          <span className="whitespace-nowrap">
            {m.name.match(/\S+$/)?.[0]}
            {m.verified && <ShieldCheck className="ml-1.5 inline h-5 w-5 align-[-2px] text-verde" aria-label="Verificado" />}
          </span>
        </a>
      </h2>
      <p className="mt-1.5 text-suave">
        {m.category}, {m.beach}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5">
        {m.reviewCount > 0 ? (
          <>
            <Star className="h-5 w-5 fill-sol text-sol" aria-hidden="true" />
            <strong>{formatDecimal(m.rating)}</strong>
            <span className="text-suave">
              em {m.reviewCount} {m.reviewCount === 1 ? 'avaliação' : 'avaliações'}
            </span>
          </>
        ) : (
          <span className="text-suave">Novo no SAQUA ON</span>
        )}
      </p>
      {m.featuredDish && (
        <p className="mt-2 leading-snug">
          {m.featuredDish}
          {m.featuredPrice && <strong className="block">{m.featuredPrice}</strong>}
        </p>
      )}
      {m.promo && <p className="mt-2 leading-snug font-bold">{m.promo}</p>}
    </div>

    <div className="flex items-center gap-2.5">
      <a href={href} className="botao botao--mar botao--menor min-h-12 flex-1 @min-[520px]:flex-none">
        Ver {categoryMenu(m.category).toLowerCase()}
      </a>
      <a
        href={whatsAppUrl(m)}
        target="_blank"
        rel="noreferrer"
        onClick={() => trackEvent(m.id, 'whatsapp')}
        aria-label={`Falar com ${m.name} no WhatsApp`}
        title="WhatsApp"
        className={iconButton}
      >
        <MessageCircle className="h-5 w-5" />
      </a>
      <a
        href={directionsUrl(m)}
        target="_blank"
        rel="noreferrer"
        onClick={() => trackEvent(m.id, 'rota')}
        aria-label={`Como chegar em ${m.name}`}
        title="Como chegar"
        className={iconButton}
      >
        <Navigation className="h-5 w-5" />
      </a>
    </div>
  </article>
);
