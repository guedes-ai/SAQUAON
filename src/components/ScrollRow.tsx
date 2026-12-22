import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ScrollRowProps {
  children: React.ReactNode;
  className?: string;
  label: string;
}

export const ScrollRow: React.FC<ScrollRowProps> = ({ children, className = '', label }) => {
  const listRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update]);

  useEffect(update);

  const scrollByPage = (dir: 1 | -1) => {
    const el = listRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrow =
    'absolute top-1/2 z-10 hidden h-14 w-14 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-mar text-white transition-colors hover:bg-mar-fundo lg:flex';

  return (
    <div className="relative">
      <ul ref={listRef} aria-label={label} className={className}>
        {children}
      </ul>
      {canPrev && (
        <button type="button" onClick={() => scrollByPage(-1)} aria-label={`Ver ${label} anteriores`} className={`${arrow} left-2`}>
          <ChevronLeft className="h-7 w-7" />
        </button>
      )}
      {canNext && (
        <button type="button" onClick={() => scrollByPage(1)} aria-label={`Ver mais ${label}`} className={`${arrow} right-2`}>
          <ChevronRight className="h-7 w-7" />
        </button>
      )}
    </div>
  );
};
