import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useData } from '../context/DataContext';

const KiosksMap = lazy(() => import('./KiosksMap').then((m) => ({ default: m.KiosksMap })));

export const HomeMap: React.FC = () => {
  const { merchants } = useData();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        seen.disconnect();
      },
      { rootMargin: '500px' }
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <section className="pt-[clamp(48px,6vw,88px)]">
      <div className="lado items-end justify-between gap-14 pb-8 xl:flex">
        <h2 className="titulo">
          Cada <span className="whitespace-nowrap">guarda-sol</span> é um lugar
        </h2>
        <p className="mt-4 max-w-[27em] flex-[1_1_17em] pb-1">
          A cor mostra o tipo: quiosque, restaurante, escola de surf, pousada ou ambulante. Toque em um para ver.{' '}
          <a href="#/quiosques" className="elo text-elo">
            Ver a lista completa
          </a>
        </p>
      </div>
      <div ref={box} className="mapa h-[430px] md:h-[560px]">
        {near && (
          <Suspense fallback={null}>
            <KiosksMap kiosks={merchants} still />
          </Suspense>
        )}
      </div>
    </section>
  );
};
