import React from 'react';
import { Star } from 'lucide-react';
import { useData } from '../context/DataContext';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { merchantHash } from '../lib/links';
import { sized } from '../lib/images';
import { categoryColor } from '../lib/categories';
import { formatDecimal } from '../lib/mar';
import { sortByPlan } from '../lib/plans';
import { ScrollRow } from './ScrollRow';
import { PlanBadge } from './PlanBadge';

export const HomeKiosks: React.FC = () => {
  const { merchants, loading } = useData();
  const list = sortByPlan(merchants).slice(0, 8);

  if (!loading && list.length === 0) return null;

  return (
    <section className="secao">
      <div className="lado flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-6">
        <h2 className="titulo">Quiosques em alta</h2>
        <a href="#/quiosques" className="elo mb-2 text-elo">
          Ver todos os lugares
        </a>
      </div>

      <ScrollRow label="lugares" className="lado no-scrollbar flex snap-x gap-7 overflow-x-auto scroll-px-(--lado) pt-4 pb-6">
        {list.length === 0
          ? [0, 1, 2, 3].map((i) => (
              <li key={i} className="w-68 shrink-0 sm:w-75">
                <div className="canga h-110 animate-pulse" />
              </li>
            ))
          : list.map((m, i) => (
              <li key={m.id} className="w-68 shrink-0 snap-start sm:w-75">
                <a href={merchantHash(m)} className="canga" style={{ '--listra': categoryColor(m.category) } as React.CSSProperties}>
                  <span className="franja" />
                  <div className="relative aspect-4/3 w-full overflow-hidden bg-areia-clara">
                    <img
                      src={sized(m.image, 640) || FALLBACK_IMAGE}
                      decoding="async"
                      alt=""
                      loading={i < 3 ? 'eager' : 'lazy'}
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
                </a>
              </li>
            ))}
      </ScrollRow>
    </section>
  );
};
