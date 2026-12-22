import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Link2, MessageCircle, Navigation, Star, X } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { api, type BusinessEvent, type Product } from '../lib/api';
import { formatDateRange, formatPrice } from '../lib/format';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { directionsUrl, merchantShareUrl } from '../lib/links';
import { formatDecimal } from '../lib/mar';
import { trackEvent } from '../lib/tracking';
import { Loading, Modal, Tabs } from './ui/Modal';
import { PlanBadge } from './PlanBadge';

interface Props {
  merchant: KioskMerchant | null;
  onClose: () => void;
  onReview?: (merchant: KioskMerchant) => void;
  onReport?: (merchant: KioskMerchant) => void;
}

const todayISO = () => new Date().toLocaleDateString('en-CA');

export const MerchantDetailModal: React.FC<Props> = ({ merchant, onClose, onReview, onReport }) => {
  const [tab, setTab] = useState('fotos');
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [produtos, setProdutos] = useState<Product[] | null>(null);
  const [eventos, setEventos] = useState<BusinessEvent[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const id = merchant?.id;

  useEffect(() => {
    if (!id) return;
    setTab('fotos');
    setIndex(0);
    setZoom(false);
    setProdutos(null);
    setEventos(null);
    setLoadFailed(false);
    setCopied(false);
    trackEvent(id, 'visita');
    let cancelled = false;
    Promise.allSettled([api.fetchProdutos(id), api.fetchEventosDoComerciante(id)]).then(([p, e]) => {
      if (cancelled) return;
      setProdutos(p.status === 'fulfilled' ? p.value.filter((x) => x.ativo) : []);
      const hoje = todayISO();
      setEventos(
        e.status === 'fulfilled'
          ? e.value.filter((x) => (x.dataFim || x.dataInicio) >= hoje).sort((a, b) => a.dataInicio.localeCompare(b.dataInicio))
          : []
      );
      if (p.status === 'rejected' && e.status === 'rejected') setLoadFailed(true);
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
      if (tab !== 'fotos' && !zoom) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape' && zoom) {
        e.stopPropagation();
        setZoom(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [merchant, tab, zoom, total]);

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

  const tabs = [
    { id: 'fotos', label: total > 1 ? `Fotos (${total})` : 'Fotos' },
    { id: 'cardapio', label: produtos ? `Cardápio (${produtos.length})` : 'Cardápio' },
    { id: 'promocoes', label: eventos ? `Promoções e eventos (${eventos.length})` : 'Promoções e eventos' },
  ];

  const photoArrow = 'absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-[#06283d]/75 text-white hover:bg-[#06283d]';

  return (
    <>
      <Modal open onClose={onClose} wide fullMobile title={merchant.name} subtitle={`${merchant.category}, ${merchant.beach}`}>
        <div className="mb-5 space-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <PlanBadge plan={merchant.plan} />
            {merchant.reviewCount > 0 && (
              <p className="flex items-center gap-1.5">
                <Star className="h-5 w-5 fill-sol text-sol" aria-hidden="true" />
                <strong>{formatDecimal(merchant.rating)}</strong>
                <span className="text-suave">em {merchant.reviewCount} avaliações</span>
              </p>
            )}
          </div>
          {merchant.specialty && <p className="text-lg leading-snug">{merchant.specialty}</p>}
          {merchant.hours && <p>{merchant.hours}</p>}
          {merchant.distanceOrAddress && <p>{merchant.distanceOrAddress}</p>}
          {merchant.amenities.length > 0 && <p className="text-suave">{merchant.amenities.join(', ')}</p>}
        </div>

        <Tabs tabs={tabs} active={tab} onChange={setTab} />

        {tab === 'fotos' && (
          <div className="space-y-3">
            <div className="relative aspect-16/10 overflow-hidden rounded-xl bg-areia-clara">
              <button type="button" onClick={() => setZoom(true)} aria-label="Ampliar foto" className="absolute inset-0 h-full w-full cursor-zoom-in -outline-offset-3!">
                <img src={photos[index]} alt={`${merchant.name}, foto ${index + 1} de ${total}`} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              </button>
              {total > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={`left-3 ${photoArrow}`}>
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className={`right-3 ${photoArrow}`}>
                    <ChevronRight className="h-6 w-6" />
                  </button>
                  <span className="legenda-foto absolute right-3 bottom-3 font-bold">
                    {index + 1} de {total}
                  </span>
                </>
              )}
            </div>
            {total > 1 && (
              <div className="flex gap-2 overflow-x-auto p-1">
                {photos.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Ver foto ${i + 1}`}
                    aria-current={i === index}
                    className={`h-16 w-22 shrink-0 cursor-pointer overflow-hidden rounded-lg ${i === index ? 'ring-3 ring-elo' : 'opacity-75 hover:opacity-100'}`}
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
            {merchant.photos.length <= 1 && <p className="text-suave">Este lugar ainda não adicionou mais fotos.</p>}
          </div>
        )}

        {tab === 'cardapio' &&
          (loadFailed ? (
            <p className="text-telha">Não foi possível carregar o cardápio agora. Tente de novo em instantes.</p>
          ) : produtos === null ? (
            <Loading />
          ) : produtos.length === 0 ? (
            <p className="text-suave">Este lugar ainda não publicou o cardápio.</p>
          ) : (
            <ul className="divide-y divide-linha">
              {produtos.map((p) => (
                <li key={p.id} className="flex items-baseline justify-between gap-5 py-4 first:pt-0">
                  <div className="min-w-0">
                    <p className="text-lg leading-snug font-bold">
                      {p.nome}
                      {p.destaque && <Star className="ml-2 inline h-5 w-5 fill-sol align-[-3px] text-sol" aria-label="Destaque" />}
                    </p>
                    {p.descricao && <p className="mt-1 text-suave">{p.descricao}</p>}
                  </div>
                  <strong className="shrink-0 text-right text-lg">{formatPrice(p.preco, p.aPartirDe)}</strong>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'promocoes' &&
          (loadFailed ? (
            <p className="text-telha">Não foi possível carregar as promoções agora. Tente de novo em instantes.</p>
          ) : eventos === null ? (
            <Loading />
          ) : eventos.length === 0 ? (
            <p className="text-suave">Nenhuma promoção ou evento ativo no momento.</p>
          ) : (
            <ul className="divide-y divide-linha">
              {eventos.map((ev) => (
                <li key={ev.id} className="py-4 first:pt-0">
                  <p className="text-suave">
                    {ev.tipo === 'promocao' ? 'Promoção' : 'Evento'}, {formatDateRange(ev.dataInicio, ev.dataFim || null)}
                    {ev.horario ? `, ${ev.horario}` : ''}
                  </p>
                  <p className="mt-0.5 text-lg leading-snug font-bold">{ev.titulo}</p>
                  {ev.descricao && <p className="mt-1">{ev.descricao}</p>}
                  {ev.linkUrl && (
                    <a href={ev.linkUrl} target="_blank" rel="noreferrer" className="elo mt-1 inline-block text-elo">
                      Saiba mais
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ))}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <a
            href={`https://wa.me/${merchant.whatsAppNumber}?text=${encodeURIComponent(`Olá! Vi o perfil do ${merchant.name} no app SAQUA ON e gostaria de tirar uma dúvida!`)}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent(merchant.id, 'whatsapp')}
            className="botao sm:col-span-2"
          >
            <MessageCircle className="h-5 w-5" />
            Falar no WhatsApp
          </a>
          <a href={directionsUrl(merchant)} target="_blank" rel="noreferrer" onClick={() => trackEvent(merchant.id, 'rota')} className="botao botao--linha">
            <Navigation className="h-5 w-5" />
            Como chegar
          </a>
          <button type="button" onClick={copyLink} className="botao botao--linha">
            {copied ? <Check className="h-5 w-5" /> : <Link2 className="h-5 w-5" />}
            {copied ? 'Link copiado!' : 'Copiar link do perfil'}
          </button>
        </div>

        {(onReview || onReport) && (
          <div className="mt-5 flex items-center justify-center gap-8">
            {onReview && (
              <button type="button" onClick={() => onReview(merchant)} className="elo min-h-11 cursor-pointer text-elo">
                Avaliar este lugar
              </button>
            )}
            {onReport && (
              <button type="button" onClick={() => onReport(merchant)} className="min-h-11 cursor-pointer text-suave underline underline-offset-4 hover:text-telha">
                Denunciar
              </button>
            )}
          </div>
        )}
      </Modal>

      {zoom && (
        <div className="sobre-mar fixed inset-0 z-[120] flex items-center justify-center bg-[#04151f]/95 p-4" onMouseDown={(e) => e.target === e.currentTarget && setZoom(false)}>
          <button type="button" onClick={() => setZoom(false)} aria-label="Fechar foto ampliada" className="absolute top-4 right-4 z-10 flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-[#06283d]/75 text-white hover:bg-mar">
            <X className="h-6 w-6" />
          </button>
          {total > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={`left-3 ${photoArrow}`}>
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className={`right-3 ${photoArrow}`}>
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <img src={photos[index]} alt={`${merchant.name}, foto ${index + 1} de ${total}`} className="max-h-full max-w-full rounded-lg object-contain" referrerPolicy="no-referrer" />
        </div>
      )}
    </>
  );
};
