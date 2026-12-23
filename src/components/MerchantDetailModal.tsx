import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Link2, MessageCircle, Navigation, ShieldCheck, Star, X } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { api, type BusinessEvent, type Product } from '../lib/api';
import { categoryMenu, findCategory } from '../lib/categories';
import { formatDateRange, formatPrice } from '../lib/format';
import { sized } from '../lib/images';
import { directionsUrl, merchantShareUrl, whatsAppUrl } from '../lib/links';
import { formatDecimal } from '../lib/mar';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { trackEvent } from '../lib/tracking';
import { useMediaQuery } from '../lib/useMediaQuery';
import { PlanBadge } from './PlanBadge';
import { Loading, Modal } from './ui/Modal';
import { Umbrella } from './Umbrella';
import { WaterEdge } from './WaterEdge';

interface Props {
  merchant: KioskMerchant | null;
  onClose: () => void;
  onReview?: (merchant: KioskMerchant) => void;
  onReport?: (merchant: KioskMerchant) => void;
}

const PRICE_RANGE = { $: 'econômico', $$: 'moderado', $$$: 'premium' };

const todayISO = () => new Date().toLocaleDateString('en-CA');
const isOpenEnded = (ev: BusinessEvent) => ev.tipo === 'promocao' && !ev.dataFim;
const isTyping = (target: EventTarget | null) => target instanceof Element && !!target.closest('input, textarea, select');

const photoArrow =
  'absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-[#06283d]/75 text-white hover:bg-[#06283d]';

const Arrows: React.FC<{ onMove: (delta: number) => void }> = ({ onMove }) => (
  <>
    <button type="button" onClick={() => onMove(-1)} aria-label="Foto anterior" className={`left-3 ${photoArrow}`}>
      <ChevronLeft className="h-6 w-6" />
    </button>
    <button type="button" onClick={() => onMove(1)} aria-label="Próxima foto" className={`right-3 ${photoArrow}`}>
      <ChevronRight className="h-6 w-6" />
    </button>
  </>
);

export const MerchantDetailModal: React.FC<Props> = ({ merchant, onClose, onReview, onReport }) => {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [produtos, setProdutos] = useState<Product[] | null>(null);
  const [eventos, setEventos] = useState<BusinessEvent[] | null>(null);
  const [menuFailed, setMenuFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const wide = useMediaQuery('(min-width: 768px)');

  const id = merchant?.id;

  useEffect(() => {
    if (!id) return;
    setIndex(0);
    setZoom(false);
    setProdutos(null);
    setEventos(null);
    setMenuFailed(false);
    setCopied(false);
    trackEvent(id, 'visita');
    let cancelled = false;
    Promise.allSettled([api.fetchProdutos(id), api.fetchEventosDoComerciante(id)]).then(([p, e]) => {
      if (cancelled) return;
      setProdutos(p.status === 'fulfilled' ? p.value.filter((x) => x.ativo) : []);
      setMenuFailed(p.status === 'rejected');
      const hoje = todayISO();
      setEventos(
        e.status === 'fulfilled'
          ? e.value.filter((x) => isOpenEnded(x) || (x.dataFim || x.dataInicio) >= hoje).sort((a, b) => a.dataInicio.localeCompare(b.dataInicio))
          : null
      );
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const photos = merchant ? (merchant.photos.length ? merchant.photos : [merchant.image || FALLBACK_IMAGE]) : [];
  const total = photos.length;
  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);

  useEffect(() => {
    if (!merchant) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape' && zoom) {
        e.stopPropagation();
        setZoom(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [merchant, zoom, total]);

  if (!merchant) return null;

  const copyLink = async () => {
    const url = merchantShareUrl(merchant);
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ title: merchant.name, text: `${merchant.name} no SAQUA ON`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      window.prompt('Copie o link deste estabelecimento:', url);
    }
  };

  const category = findCategory(merchant.category);
  const offers = eventos ?? (merchant.promo ? [{ id: 'capa', titulo: merchant.promo } as BusinessEvent] : []);
  const facts = [
    ['Endereço', merchant.distanceOrAddress !== merchant.beach && merchant.distanceOrAddress],
    ['Horário', merchant.hours],
    ['Preço', merchant.priceRange && `${merchant.priceRange}, ${PRICE_RANGE[merchant.priceRange]}`],
    ['O que tem', merchant.amenities.join(', ')],
  ].filter(([, value]) => value);

  const prints = (
    <div className="relative">
      <div className="na-areia -rotate-1 bg-white p-2">
        <div className="relative aspect-4/3 overflow-hidden bg-areia-clara">
          <button type="button" onClick={() => setZoom(true)} aria-label="Ampliar foto" className="absolute inset-0 h-full w-full cursor-zoom-in -outline-offset-3!">
            <img
              src={sized(photos[index], 1000)}
              alt={`${merchant.name}, foto ${index + 1} de ${total}`}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          </button>
          {total > 1 && (
            <>
              <Arrows onMove={go} />
              <span className="legenda-foto absolute right-3 bottom-3 font-bold">
                {index + 1} de {total}
              </span>
            </>
          )}
        </div>
      </div>
      {total > 1 && (
        <ul className="no-scrollbar mt-4 flex gap-2.5 p-1 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 md:flex-wrap">
          {photos.map((url, i) => (
            <li key={url} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === index}
                className={`block h-13 w-17 cursor-pointer bg-white p-1 shadow-[4px_2px_0_var(--sombra)] ${i === index ? 'outline-3 outline-elo' : ''}`}
              >
                <img src={sized(url, 200)} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const linkButton = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5';

  return (
    <>
      <Modal
        open
        large
        fullMobile
        asideWide
        onClose={onClose}
        title={merchant.name}
        aside={
          wide && (
            <div className="absolute inset-0 overflow-hidden bg-areia">
              <p className="bg-raso px-8 pt-7 pb-1 font-display text-xl leading-tight font-bold text-white">{merchant.beach}</p>
              <WaterEdge className="h-12! lg:h-14!" />
              {category && (
                <Umbrella color={category.color} turn={category.turn} thing={category.thing} className="abre absolute -right-12 -bottom-14 w-80" />
              )}
              <div className="px-7 pt-1">{prints}</div>
            </div>
          )
        }
        heading={
          <div className="min-w-0">
            <h2 className="pb-0.5 text-[1.75rem] sm:text-[2.125rem]">
              {merchant.name}
              {merchant.verified && <ShieldCheck className="ml-2 inline h-6 w-6 align-[-2px] text-verde" aria-label="Verificado" />}
            </h2>
            <p className="mt-1 text-suave">{wide ? merchant.category : `${merchant.category}, ${merchant.beach}`}</p>
          </div>
        }
        footer={
          <div className="flex gap-3">
            <a href={whatsAppUrl(merchant)} target="_blank" rel="noreferrer" onClick={() => trackEvent(merchant.id, 'whatsapp')} className="botao flex-1 px-3">
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span>
                <span className="max-lg:sr-only">Falar no </span>WhatsApp
              </span>
            </a>
            <a href={directionsUrl(merchant)} target="_blank" rel="noreferrer" onClick={() => trackEvent(merchant.id, 'rota')} className="botao botao--linha flex-1 px-3">
              <Navigation className="h-5 w-5 shrink-0" />
              Como chegar
            </a>
          </div>
        }
      >
        {!wide && <div className="-mx-5 -mt-1 mb-6 overflow-hidden bg-areia px-5 pt-6 pb-7">{prints}</div>}

        <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <PlanBadge plan={merchant.plan} />
          {merchant.reviewCount > 0 ? (
            <span className="flex items-center gap-1.5">
              <Star className="h-5 w-5 fill-sol text-sol" aria-hidden="true" />
              <strong>{formatDecimal(merchant.rating)}</strong>
              <span className="text-suave">
                em {merchant.reviewCount} {merchant.reviewCount === 1 ? 'avaliação' : 'avaliações'}
              </span>
            </span>
          ) : (
            <span className="text-suave">Novo no SAQUA ON</span>
          )}
        </p>
        {merchant.specialty && <p className="mt-3 text-xl leading-snug">{merchant.specialty}</p>}

        {offers.length > 0 && (
          <section aria-label="Promoções e eventos" className="mt-6 rounded-xl bg-sol px-5 text-noite">
            <ul className="divide-y divide-[#06283d]/25">
              {offers.map((ev) => (
                <li key={ev.id} className="py-4">
                  <p className="font-display text-[1.4375rem] leading-tight font-bold">{ev.titulo}</p>
                  {ev.dataInicio && (
                    <p className="mt-1">
                      {ev.tipo === 'promocao' ? 'Promoção' : 'Evento'}, {isOpenEnded(ev) && 'desde '}
                      {formatDateRange(ev.dataInicio, ev.dataFim || null)}
                      {ev.horario ? `, ${ev.horario}` : ''}
                    </p>
                  )}
                  {ev.descricao && <p className="mt-1">{ev.descricao}</p>}
                  {ev.linkUrl && (
                    <a href={ev.linkUrl} target="_blank" rel="noreferrer" className="elo mt-1 inline-block">
                      Saiba mais
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-8">
          <h3 className="text-[1.625rem]">{categoryMenu(merchant.category)}</h3>
          <div className="mt-3">
            {menuFailed ? (
              <p className="text-telha">Não foi possível carregar os preços agora. Tente de novo em instantes.</p>
            ) : produtos === null ? (
              <Loading />
            ) : produtos.length === 0 ? (
              <p className="text-suave">Este lugar ainda não publicou os preços.</p>
            ) : (
              <ul className="divide-y divide-linha border-y border-linha">
                {produtos.map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-5 py-3.5">
                    <div className="min-w-0">
                      <p className="text-lg leading-snug font-bold">
                        {p.nome}
                        {p.destaque && <Star className="ml-2 inline h-5 w-5 fill-sol align-[-3px] text-sol" aria-label="Destaque" />}
                      </p>
                      {p.descricao && <p className="mt-0.5 text-suave">{p.descricao}</p>}
                    </div>
                    <strong className="shrink-0 text-right text-lg">{formatPrice(p.preco, p.aPartirDe)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {facts.length > 0 && (
          <section className="mt-8">
            <h3 className="text-[1.625rem]">Sobre o lugar</h3>
            <dl className="mt-3 divide-y divide-linha border-y border-linha">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[6rem_1fr] gap-3 py-3">
                  <dt className="text-suave">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-7">
          {onReview && (
            <button type="button" onClick={() => onReview(merchant)} className={`${linkButton} elo text-elo`}>
              Avaliar este lugar
            </button>
          )}
          <button type="button" onClick={copyLink} className={`${linkButton} elo text-elo`}>
            {copied ? <Check className="h-5 w-5" /> : <Link2 className="h-5 w-5" />}
            {copied ? 'Link copiado!' : 'Copiar link'}
          </button>
          {onReport && (
            <button type="button" onClick={() => onReport(merchant)} className={`${linkButton} text-suave underline underline-offset-4 hover:text-telha`}>
              Denunciar
            </button>
          )}
        </div>
      </Modal>

      {zoom && (
        <div className="sobre-mar fixed inset-0 z-[120] flex items-center justify-center bg-[#04151f]/95 p-4" onMouseDown={(e) => e.target === e.currentTarget && setZoom(false)}>
          <button type="button" onClick={() => setZoom(false)} aria-label="Fechar foto ampliada" className="absolute top-4 right-4 z-10 flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-[#06283d]/75 text-white hover:bg-mar">
            <X className="h-6 w-6" />
          </button>
          {total > 1 && <Arrows onMove={go} />}
          <img src={sized(photos[index], 1600)} alt={`${merchant.name}, foto ${index + 1} de ${total}`} className="max-h-full max-w-full rounded-lg object-contain" referrerPolicy="no-referrer" />
        </div>
      )}
    </>
  );
};
