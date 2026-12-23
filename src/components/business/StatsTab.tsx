import React, { useEffect, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { api, type BusinessDetails, type DailyStat } from '../../lib/api';
import { merchantShareUrl } from '../../lib/links';
import { translateDbError } from '../../lib/validation';
import type { KioskMerchant } from '../../types';
import { btnGhost, btnPrimary, inputCls, Loading, Notice } from '../ui/Modal';

interface StatsTabProps {
  biz: BusinessDetails;
  publicProfile?: KioskMerchant;
  onSeePlans: () => void;
}

type Metric = 'visitas' | 'whatsapp' | 'rota';

const METRICS: { key: Metric; label: string }[] = [
  { key: 'visitas', label: 'Visitas ao perfil' },
  { key: 'whatsapp', label: 'Cliques no WhatsApp' },
  { key: 'rota', label: 'Pedidos de rota' },
];

const TABLE_MISSING = 'PGRST205';

const dayISO = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString('en-CA');
};
const shortDay = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');
const sumLast = (rows: DailyStat[], days: number, key: Metric) =>
  rows.filter((r) => r.dia >= dayISO(days - 1)).reduce((total, r) => total + r[key], 0);

export const StatsTab: React.FC<StatsTabProps> = ({ biz, publicProfile, onSeePlans }) => {
  const [rows, setRows] = useState<DailyStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notReady, setNotReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasStats = biz.plano !== 'gratuito';

  useEffect(() => {
    if (!hasStats) return;
    api.fetchEstatisticas(biz.id, 30).then(setRows).catch((err) => {
      if (err?.code === TABLE_MISSING) setNotReady(true);
      else setError(translateDbError(err));
    });
  }, [biz.id, hasStats]);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copie o link do seu perfil:', url);
    }
  };

  const chart = Array.from({ length: 14 }, (_, i) => dayISO(13 - i)).map((iso) => ({
    label: shortDay(iso),
    visitas: rows?.find((r) => r.dia === iso)?.visitas ?? 0,
  }));
  const top = Math.max(1, ...chart.map((c) => c.visitas));

  return (
    <div className="space-y-9">
      {publicProfile && (
        <div>
          <h3 className="text-2xl">Link do seu perfil</h3>
          <p className="mt-1 text-suave">Coloque na bio do Instagram ou mande no WhatsApp: quem abre cai direto na sua página.</p>
          <div className="mt-3 flex gap-2.5">
            <input readOnly value={merchantShareUrl(publicProfile)} onFocus={(e) => e.currentTarget.select()} className={inputCls} aria-label="Link do perfil" />
            <button type="button" onClick={() => void copy(merchantShareUrl(publicProfile))} className={`${btnGhost} shrink-0`}>
              {copied ? <Check className="h-5 w-5" /> : <Link2 className="h-5 w-5" />} {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      )}

      {!hasStats ? (
        <div className="rounded-2xl bg-areia-clara px-6 py-10 text-center">
          <h3 className="text-3xl">Veja quem passa pelo seu perfil</h3>
          <p className="mx-auto mt-2 max-w-[30em]">Nos planos Pro e Master você acompanha as visitas, os cliques no WhatsApp e os pedidos de rota.</p>
          <button type="button" onClick={onSeePlans} className={`${btnPrimary} mt-6`}>Ver planos</button>
        </div>
      ) : notReady ? (
        <p className="rounded-2xl bg-areia-clara px-6 py-10 text-center">
          A contagem de visitas ainda não foi ligada no SAQUA ON. Assim que for, os seus números aparecem aqui.
        </p>
      ) : error ? (
        <Notice kind="error">{error}</Notice>
      ) : !rows ? (
        <Loading />
      ) : (
        <>
          <dl className="grid gap-6 sm:grid-cols-3">
            {METRICS.map((m) => (
              <div key={m.key}>
                <dt className="font-bold">{m.label}</dt>
                <dd>
                  <span className="mt-1 block font-display text-6xl leading-none font-extrabold tracking-tight">{sumLast(rows, 30, m.key)}</span>
                  <span className="mt-2 block leading-snug text-suave">em 30 dias, {sumLast(rows, 7, m.key)} nos últimos 7</span>
                </dd>
              </div>
            ))}
          </dl>

          <div>
            <h3 className="text-2xl">Visitas nos últimos 14 dias</h3>
            <div className="mt-4 flex h-36 items-end gap-1.5 border-b border-tinta/40" role="img" aria-label={`Visitas por dia: ${chart.map((c) => `${c.label}, ${c.visitas}`).join('; ')}`}>
              {chart.map((c) => (
                <div key={c.label} className="flex h-full flex-1 items-end" title={`${c.label}: ${c.visitas} visitas`}>
                  <div className="w-full rounded-t bg-elo" style={{ height: `${(c.visitas / top) * 100}%` }} />
                </div>
              ))}
            </div>
            <p className="mt-1.5 flex justify-between text-sm text-suave"><span>{chart[0].label}</span><span>{chart[13].label}</span></p>
          </div>
          <p className="text-sm text-suave">Cada pessoa conta uma visita por vez que abre o navegador. Cliques no WhatsApp e pedidos de rota contam sempre.</p>
        </>
      )}
    </div>
  );
};
