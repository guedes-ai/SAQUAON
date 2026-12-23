import React from 'react';
import { Star } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { categoryColor } from '../lib/categories';
import { sized } from '../lib/images';
import { formatDecimal } from '../lib/mar';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { PlanBadge } from './PlanBadge';

export type MerchantCardInfo = Pick<KioskMerchant, 'name' | 'category' | 'beach' | 'image' | 'plan' | 'promo' | 'rating' | 'reviewCount'>;

interface MerchantCardProps {
  merchant: MerchantCardInfo;
  href?: string;
  eager?: boolean;
}

export const MerchantCard: React.FC<MerchantCardProps> = ({ merchant: m, href, eager }) => {
  const Tag = href ? 'a' : 'div';
  return (
    <Tag href={href} className="canga" style={{ '--listra': categoryColor(m.category) } as React.CSSProperties}>
      <span className="franja" />
      <div className="relative aspect-4/3 w-full overflow-hidden bg-areia-clara">
        <img
          src={sized(m.image, 640) || FALLBACK_IMAGE}
          decoding="async"
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <PlanBadge plan={m.plan} className="absolute top-2 left-2" />
      </div>
      <h3 className="mt-4 text-[1.625rem]">{m.name}</h3>
      <p className="mt-1.5 text-suave">
        {m.category}, {m.beach}
      </p>
      {m.promo && <p className="mt-2 leading-snug font-bold">{m.promo}</p>}
      <p className="mt-auto flex items-center gap-1.5 pt-3 pb-1">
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
      <span className="franja" />
    </Tag>
  );
};
