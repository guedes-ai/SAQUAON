import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useData } from '../context/DataContext';
import { categoryColor } from '../lib/categories';
import { umbrella } from '../lib/umbrella';
import type { PlanCode } from '../types';
import { BeachThingDrawing, Umbrella } from './Umbrella';

interface MerchantConversionProps {
  onOpenMerchantModal: (planCode?: PlanCode) => void;
}

const KIOSK = categoryColor('Quiosque');

const asImage = (drawing: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-108 -108 216 216">${drawing}</svg>`)}")`;

interface RulerProps {
  label: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  step: number;
  minText: string;
  maxText: string;
  thumb: string;
  onChange: (value: number) => void;
}

const Ruler: React.FC<RulerProps> = ({ label, value, valueText, min, max, step, minText, maxText, thumb, onChange }) => (
  <label className="block">
    <span className="flex flex-wrap items-baseline justify-between gap-x-6">
      <span className="text-lg">{label}</span>
      <strong className="font-display text-3xl font-extrabold tracking-tight">{valueText}</strong>
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-valuetext={valueText}
      onChange={(e) => onChange(parseInt(e.target.value, 10))}
      className="regua mt-1 block"
      style={{ '--puxador': thumb, '--cheio': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
    />
    <span className="flex justify-between gap-6 text-sm">
      <span>{minText}</span>
      <span className="text-right">{maxText}</span>
    </span>
  </label>
);

const PlanUmbrella: React.FC<{ paid: boolean }> = ({ paid }) => (
  <svg
    viewBox="-106 -106 212 212"
    className="guarda-sol w-24"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: useMemo(() => umbrella({ color: KIOSK, turn: 0.2, star: paid }), [paid]) }}
  />
);

export const MerchantConversion: React.FC<MerchantConversionProps> = ({ onOpenMerchantModal }) => {
  const { plans, loading } = useData();
  const proPlan = plans.find((plan) => plan.id === 'pago');

  const [dailyVisitors, setDailyVisitors] = useState<number>(60);
  const [averageTicket, setAverageTicket] = useState<number>(45);

  const estimatedNewCustomersPerMonth = Math.round(dailyVisitors * 0.35 * 30 * 0.15);
  const estimatedExtraRevenue = estimatedNewCustomersPerMonth * averageTicket;

  const thumbs = useMemo(
    () => [KIOSK, categoryColor('Restaurante')].map((color) => asImage(umbrella({ color, turn: 0.2, view: 'mapa' }))),
    []
  );

  return (
    <div id="comerciantes" className="scroll-mt-20">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-[17vw] -right-[24vw] w-[84vw] lg:-top-[4vw] lg:-right-[7vw] lg:w-[50vw]" aria-hidden="true">
          <Umbrella color={KIOSK} turn={0.2} />
          <BeachThingDrawing thing="prato" rotation={-20} className="absolute bottom-[10%] left-[3%] w-[13%]" />
          <BeachThingDrawing thing="coco" rotation={-10} className="absolute bottom-[1%] left-[14%] w-[13%]" />
        </div>
        <div className="lado relative pt-[70vw] pb-14 lg:flex lg:min-h-[640px] lg:flex-col lg:justify-center lg:py-20">
          <div className="lg:max-w-[52%]">
            <h1 className="titulo">Transforme turistas em clientes fiéis no seu quiosque</h1>
            <p className="mt-5 max-w-[36em] text-lg">
              Mais de 180 mil turistas passam pelas praias de Saquarema ao longo do ano. No SAQUA ON, seu estabelecimento
              ganha visibilidade prioritária, cardápio digital e reservas diretas no seu WhatsApp, garantindo movimento até
              nos meses de baixa temporada.
            </p>
            <button type="button" onClick={() => onOpenMerchantModal()} className="botao botao--mar mt-7">
              Cadastrar meu negócio
            </button>
          </div>
        </div>
      </section>

      <section className="sobre-mar bg-mar text-white">
        <div className="lado secao grid items-center gap-x-20 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h2 className="titulo-menor">Quanto o SAQUA ON pode somar ao seu faturamento?</h2>
            <p className="mt-3 max-w-[34em] text-lg">
              Ajuste os valores do seu quiosque ou ponto comercial para simular a captação média com o plano Pro.
            </p>
            <div className="mt-9 space-y-9">
              <Ruler
                label="Média de clientes atendidos por dia"
                value={dailyVisitors}
                valueText={`${dailyVisitors} pessoas`}
                min={20}
                max={300}
                step={10}
                minText="Pequeno quiosque (20)"
                maxText="Grande orla Itaúna (300)"
                thumb={thumbs[0]}
                onChange={setDailyVisitors}
              />
              <Ruler
                label="Gasto médio por cliente (ticket médio)"
                value={averageTicket}
                valueText={`R$ ${averageTicket}`}
                min={15}
                max={150}
                step={5}
                minText="Mate/água de coco (R$ 15)"
                maxText="Almoço com frutos do mar (R$ 150)"
                thumb={thumbs[1]}
                onChange={setAverageTicket}
              />
            </div>
          </div>

          <div>
            <p className="text-lg">Aumento estimado de faturamento</p>
            <output className="mt-2 block font-display leading-none font-black tracking-tighter text-sol" aria-live="polite">
              <span className="block text-4xl">+ R$</span>
              <span className="block text-[clamp(5rem,11vw,10.5rem)] leading-[0.86]">{estimatedExtraRevenue.toLocaleString('pt-BR')}</span>
            </output>
            <p className="mt-4 text-lg font-bold">em média por mês (~{estimatedNewCustomersPerMonth} novos pedidos diretos)</p>
            <p className="mt-4 max-w-[30em]">
              Investimento de apenas R$ {proPlan?.price ?? '49'}/mês no plano <strong>Saqua Pro</strong>. Retorno estimado em menos de 1 semana!
            </p>
            <button type="button" onClick={() => onOpenMerchantModal('pago')} className="botao mt-6">
              Quero começar agora
            </button>
          </div>
        </div>
      </section>

      <section className="secao lado">
        <h2 className="titulo">Planos</h2>
        {plans.length === 0 && <p className="mt-6 text-lg">{loading ? 'Carregando planos...' : 'Planos indisponíveis no momento.'}</p>}
        <ul className="mt-10 grid items-stretch gap-x-8 gap-y-12 lg:grid-cols-3">
          {plans.map((tier) => (
            <li
              key={tier.id}
              className={`flex flex-col items-start md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-center md:max-lg:gap-x-12 ${tier.highlight ? 'na-areia bg-papel p-6 sm:p-9' : 'lg:py-9'}`}
            >
              <div>
                <PlanUmbrella paid={tier.id !== 'gratuito'} />
                <h3 className="titulo-menor mt-5">{tier.name}</h3>
                <p className={tier.highlight ? 'plan-badge plan-badge--master mt-3' : 'mt-2 font-bold'}>{tier.badge}</p>
                <p className="mt-3 max-w-[32em]">{tier.description}</p>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
                  <strong className="font-display text-[4.25rem] leading-none font-black tracking-tighter">
                    <span className="mr-1 text-3xl tracking-tight">R$</span>
                    {tier.price}
                  </strong>
                  <span className="text-suave">{Number(tier.price) === 0 ? tier.period : `por ${tier.period}`}</span>
                </p>
              </div>
              <ul className="mt-6 mb-8 space-y-2.5 md:max-lg:my-0">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-elo" strokeWidth={3} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => onOpenMerchantModal(tier.id)} className={`botao mt-auto w-full md:max-lg:col-span-2 md:max-lg:mt-8 ${tier.highlight ? '' : 'botao--linha'}`}>
                {tier.ctaText}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
