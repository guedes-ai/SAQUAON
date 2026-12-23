import React from 'react';
import { useData } from '../context/DataContext';
import { merchantHash } from '../lib/links';
import { sortByPlan } from '../lib/plans';
import { MerchantCard } from './MerchantCard';
import { ScrollRow } from './ScrollRow';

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
                <MerchantCard merchant={m} href={merchantHash(m)} eager={i < 3} />
              </li>
            ))}
      </ScrollRow>
    </section>
  );
};
