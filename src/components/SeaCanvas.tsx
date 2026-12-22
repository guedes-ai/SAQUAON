import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createSea, type SeaPainter } from '../lib/seaShader';
import { useTheme } from '../lib/theme';
import type { SeaConditions } from '../types';

interface SeaCanvasProps {
  shoreRef: React.RefObject<HTMLElement | null>;
  sea?: SeaConditions;
}

const TIDE_RANGE = 44;

export const SeaCanvas: React.FC<SeaCanvasProps> = ({ shoreRef, sea }) => {
  const box = useRef<HTMLDivElement>(null);
  const painter = useRef<SeaPainter | null>(null);
  const { theme } = useTheme();
  const [waterEnd, setWaterEnd] = useState(560);

  const view = {
    shore: Math.round(waterEnd + ((sea?.tide?.level ?? 0.5) - 0.5) * TIDE_RANGE),
    wave: sea?.waveHeight ?? 0.8,
    lagoon: sea?.lagoon ?? false,
    night: theme === 'escuro',
  };
  const latest = useRef(view);
  latest.current = view;

  useLayoutEffect(() => {
    const mark = shoreRef.current;
    const beach = box.current?.parentElement;
    if (!mark?.parentElement || !beach) return;
    const measure = () => setWaterEnd(mark.getBoundingClientRect().bottom - beach.getBoundingClientRect().top);
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(beach);
    sizes.observe(mark.parentElement);
    return () => sizes.disconnect();
  }, [shoreRef]);

  useEffect(() => {
    const parent = box.current;
    if (!parent) return;
    const canvas = document.createElement('canvas');
    parent.append(canvas);
    canvas.addEventListener('webglcontextlost', () => delete canvas.dataset.pronto);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const sea = createSea({ canvas, view: latest.current, animated: !calm, onReady: () => (canvas.dataset.pronto = '') });
    painter.current = sea;
    const seen = new IntersectionObserver(([entry]) => sea?.setRunning(entry.isIntersecting));
    seen.observe(parent);
    return () => {
      seen.disconnect();
      sea?.destroy();
      painter.current = null;
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    painter.current?.set({ shore: view.shore, wave: view.wave, lagoon: view.lagoon, night: view.night });
  }, [view.shore, view.wave, view.lagoon, view.night]);

  return <div ref={box} className="mar-tela" style={{ '--beira': `${view.shore}px` } as React.CSSProperties} aria-hidden="true" />;
};
