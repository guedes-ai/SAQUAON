import React, { useRef } from 'react';
import { RotateCw } from 'lucide-react';
import { useData } from '../context/DataContext';
import { BIG_SEA_METERS, NO_DATA, formatDecimal, formatTemp, formatTide, formatWind, seaHeadline, tideDetail, wavePace, windSide } from '../lib/mar';
import type { SeaConditions } from '../types';
import { SeaCanvas } from './SeaCanvas';
import { SeaCredit } from './SeaCredit';

const WAITING: SeaConditions = {
  lagoon: false,
  waveHeight: 1,
  wavePeriod: 8,
  waterTemp: 24,
  airTemp: 24,
  windSpeed: 10,
  windFrom: 45,
  tide: { rising: true, until: '12h', level: 0 },
};

const WaveNumber: React.FC<{ sea?: SeaConditions }> = ({ sea }) => {
  if (!sea) return <p className="altura invisible" aria-hidden="true">0,0</p>;
  if (sea.lagoon) return <p className="altura altura--palavra">Sem ondas</p>;
  return (
    <p className="altura">
      <span className="sr-only">Altura das ondas: </span>
      {sea.waveHeight == null ? NO_DATA : formatDecimal(sea.waveHeight)}
      {sea.waveHeight != null && <small>m</small>}
    </p>
  );
};

const SeaFacts: React.FC<{ sea: SeaConditions }> = ({ sea }) => {
  const facts = [
    { label: 'Vento', value: formatWind(sea), detail: windSide(sea) },
    ...(sea.lagoon ? [] : [{ label: 'Água', value: formatTemp(sea.waterTemp), detail: 'Na superfície' }]),
    ...(sea.lagoon ? [] : [{ label: 'Maré', value: formatTide(sea), detail: tideDetail(sea) }]),
    { label: 'Ar', value: formatTemp(sea.airTemp), detail: 'Na sombra' },
  ];
  return (
    <dl className="fatos">
      {facts.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>
            {f.value}
            {f.detail && f.value !== NO_DATA && <span>{f.detail}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
};

interface SeaNowProps {
  id?: string;
  beachId: string;
  where: string;
  fallbackTitle?: string;
  picker?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export const SeaNow: React.FC<SeaNowProps> = ({ id, beachId, where, fallbackTitle, picker, action, children }) => {
  const { sea, seaStatus, reloadSea } = useData();
  const shore = useRef<HTMLSpanElement>(null);
  const now = sea?.beaches[beachId];
  const failed = !now && seaStatus === 'erro';
  const waiting = !sea && !failed;
  const facts = waiting ? WAITING : now;

  return (
    <section id={id} className="praia sob-topo sobre-mar">
      <div className="agua lado">
        {picker}
        <div className="agua-grade" aria-live={picker ? 'polite' : undefined}>
          <div>
            <h1 className={`agua-titulo ${waiting ? 'max-[500px]:min-h-[2lh]' : ''}`}>{failed && fallbackTitle ? fallbackTitle : seaHeadline(where, now)}</h1>
            {facts && <SeaCredit className="mt-2" />}
            {failed ? (
              <div className="mt-6 max-w-md">
                <p className="text-lg">A previsão do mar não carregou. Tente de novo em instantes.</p>
                <button type="button" onClick={() => void reloadSea()} className="botao mt-5">
                  <RotateCw className="h-5 w-5" />
                  Tentar de novo
                </button>
              </div>
            ) : !now && sea ? (
              <p className="mt-6 text-lg">Ainda não temos previsão para esta praia.</p>
            ) : (
              <WaveNumber sea={now} />
            )}
            <span ref={shore} className="beira" aria-hidden="true" />
          </div>

          <div>
            {facts && (
              <div className={waiting ? 'invisible' : undefined}>
                <SeaFacts sea={facts} />
                {wavePace(facts) && <p className="mt-5">{wavePace(facts)}</p>}
              </div>
            )}
            {(now?.waveHeight ?? 0) >= BIG_SEA_METERS && <p className="mt-4 text-lg font-bold">Mar grande. Evite entrar na água.</p>}
            {action}
          </div>
        </div>
      </div>

      {children}

      <SeaCanvas shoreRef={shore} sea={now} />
    </section>
  );
};
