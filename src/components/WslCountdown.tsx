import React, { useEffect, useState } from 'react';
import { WSL_NEXT_EVENT } from '../lib/wsl';

function remaining(targetMs: number, nowMs: number) {
  const total = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  return {
    done: total === 0,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export const WslCountdown: React.FC = () => {
  const target = new Date(WSL_NEXT_EVENT.startsAt).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const t = remaining(target, now);

  if (t.done) {
    return (
      <p className="mt-4 text-lg font-bold" role="status">
        A etapa começou! Acompanhe as baterias em Itaúna.
      </p>
    );
  }

  const boxes: { label: string; value: string }[] = [
    { label: 'dias', value: String(t.days) },
    { label: 'horas', value: pad(t.hours) },
    { label: 'min', value: pad(t.minutes) },
    { label: 'seg', value: pad(t.seconds) },
  ];

  return (
    <div className="mt-5">
      <p className="sr-only">Faltam {t.days} dias para a etapa da WSL em Saquarema.</p>
      <div className="flex gap-5 sm:gap-7" aria-hidden="true">
        {boxes.map((b) => (
          <div key={b.label}>
            <div className="font-display text-4xl leading-none font-extrabold tabular-nums">{b.value}</div>
            <div className="mt-1">{b.label}</div>
          </div>
        ))}
      </div>
      {!WSL_NEXT_EVENT.dateConfirmed && <p className="mt-2">Data prevista: a WSL ainda vai confirmar o dia exato.</p>}
    </div>
  );
};
