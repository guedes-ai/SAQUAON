import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { getInitials } from '../lib/format';
import { Star, ChevronDown } from 'lucide-react';

export const SocialProofAndFaq: React.FC = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const { testimonials } = useData();

  const faqs = [
    {
      q: 'O SAQUA ON é gratuito para turistas e moradores?',
      a: 'Sim, 100% gratuito! Qualquer pessoa pode ver a previsão do mar, buscar quiosques, cardápios e eventos sem pagar nada e sem burocracia.',
    },
    {
      q: 'De onde vêm os dados de ondas, vento e temperatura?',
      a: 'Do Open-Meteo, um serviço de previsão do tempo e do mar. Os números se atualizam sozinhos, mas são uma previsão, não uma medição feita na praia, e não mostram as correntezas. Antes de entrar no mar, olhe a bandeira e fale com o guarda-vidas.',
    },
    {
      q: 'Como funciona para quiosques, ambulantes e comerciantes anunciarem?',
      a: 'É muito simples! O comerciante pode começar no plano Onda Livre (gratuito) para ter sua localização e WhatsApp listados, ou optar pelos planos Pro e Master para figurar no topo das buscas, ter cardápio digital completo e receber reservas diretas.',
    },
    {
      q: 'Preciso baixar algum aplicativo pesado no meu celular?',
      a: 'Não! O SAQUA ON foi desenvolvido como uma Plataforma Web de carregamento ultrarrápido (PWA). Você pode acessar direto do navegador em qualquer smartphone ou computador e, se quiser, adicionar o ícone à sua tela inicial com 1 clique.',
    },
    {
      q: 'A plataforma cumpre as normas da LGPD (Lei Geral de Proteção de Dados)?',
      a: 'Com certeza. Seguimos rigorosamente todas as diretrizes da LGPD (Lei 13.709/2018). Seus dados cadastrais e preferências de navegação são protegidos com criptografia e nunca são repassados a terceiros.',
    },
  ];

  return (
    <section className="secao">
      {testimonials.length > 0 && (
        <div className="lado mb-[clamp(64px,8vw,120px)]">
          <h2 className="titulo max-w-[15em]">Aprovado por surfistas, banhistas e comerciantes</h2>
          <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-3">
            {testimonials.map((item) => (
              <figure key={item.id} className="flex flex-col border-t-2 border-tinta pt-5">
                <p className="flex gap-1" aria-label={`${item.rating} de 5 estrelas`}>
                  {[...Array(item.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-current" aria-hidden="true" />
                  ))}
                </p>
                <blockquote className="mt-4 text-xl leading-normal">{item.content}</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-6">
                  {item.avatar ? (
                    <img src={item.avatar} alt="" className="h-13 w-13 shrink-0 rounded-xl object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-mar font-bold text-white">
                      {getInitials(item.author)}
                    </span>
                  )}
                  <span className="leading-snug">
                    <strong className="block">{item.author}</strong>
                    <span className="text-suave">
                      {item.role}, {item.location}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      <div className="lado grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.5fr]">
        <h2 className="titulo">Perguntas frequentes</h2>
        <div className="divide-y divide-linha border-y border-linha">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.q}>
                <h3 className="font-sans text-lg leading-snug font-bold tracking-normal">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-5 py-5 text-left hover:text-elo"
                  >
                    {faq.q}
                    <ChevronDown className={`h-6 w-6 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                </h3>
                {isOpen && <p className="max-w-[40em] pr-10 pb-6">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
