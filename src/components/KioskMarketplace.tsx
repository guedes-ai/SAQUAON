import React, { useEffect, useState } from 'react';
import { Heart, MessageCircle, Navigation, Search, ShieldCheck, Star } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { useData } from '../context/DataContext';
import { CATEGORIES, categoryHash } from '../lib/categories';
import { sized } from '../lib/images';
import { directionsUrl, merchantHash } from '../lib/links';
import { formatDecimal } from '../lib/mar';
import { FALLBACK_IMAGE } from '../lib/placeholders';
import { isFeatured, sortByPlan } from '../lib/plans';
import { useMerchantSlug, useRouteParam } from '../lib/router';
import { trackEvent } from '../lib/tracking';
import { useMediaQuery } from '../lib/useMediaQuery';
import { KiosksMap } from './KiosksMap';
import { MerchantDetailModal } from './MerchantDetailModal';
import { PlanBadge } from './PlanBadge';
import { Umbrella } from './Umbrella';

interface KioskMarketplaceProps {
  onOpenMerchantModal: () => void;
  filteredBeach?: string;
  onClearBeachFilter: () => void;
  onReview: (merchant: KioskMerchant) => void;
  onReport?: (merchant: KioskMerchant) => void;
}

const FAVORITES_KEY = 'saquaon:favoritos';

const readFavorites = (): string[] => {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export const KioskMarketplace: React.FC<KioskMarketplaceProps> = ({
  onOpenMerchantModal,
  filteredBeach,
  onClearBeachFilter,
  onReview,
  onReport,
}) => {
  const { merchants, loading, error } = useData();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'padrao' | 'nota'>('padrao');
  const [view, setView] = useState<'lista' | 'mapa'>(() => (window.location.hash === '#mapa' ? 'mapa' : 'lista'));
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sideBySide = useMediaQuery('(min-width: 1024px)');

  const typeSlug = useRouteParam('tipo');
  const category = CATEGORIES.find((c) => c.slug === typeSlug);

  const slug = useMerchantSlug();
  const detail = slug ? merchants.find((m) => (m.slug ?? m.id) === slug || m.id === slug) ?? null : null;
  const openDetail = (m: KioskMerchant) => {
    window.location.hash = merchantHash(m) + (category ? `?tipo=${category.slug}` : '');
  };
  const listHash = category ? categoryHash(category) : '#/quiosques';
  const closeDetail = () => {
    window.location.hash = listHash;
  };

  useEffect(() => {
    if (slug && !loading && !error && !detail) window.location.hash = '#/quiosques';
  }, [slug, loading, error, detail]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filteredMerchants = (sortBy === 'padrao' ? sortByPlan(merchants) : merchants)
    .filter((merchant) => {
      if (filteredBeach && !merchant.beach.toLowerCase().includes(filteredBeach.toLowerCase())) return false;
      if (category && merchant.category !== category.id) return false;
      if (onlyFavorites && !favorites.includes(merchant.id)) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matches =
          merchant.name.toLowerCase().includes(q) ||
          (merchant.featuredDish ?? '').toLowerCase().includes(q) ||
          merchant.specialty.toLowerCase().includes(q) ||
          merchant.beach.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    })
    .sort((x, y) => (sortBy === 'nota' ? y.rating - x.rating || y.reviewCount - x.reviewCount : 0));
  const hasFeatured = sortBy === 'padrao' && filteredMerchants.some(isFeatured);

  const mappedCount = filteredMerchants.filter((m) => typeof m.lat === 'number' && typeof m.lng === 'number').length;
  const hasActiveFilter = !!filteredBeach || !!category || searchQuery.trim() !== '' || onlyFavorites;
  const showMap = sideBySide || view === 'mapa';
  const showList = sideBySide || view === 'lista';

  const resetFilters = () => {
    setSearchQuery('');
    setOnlyFavorites(false);
    onClearBeachFilter();
    window.location.hash = '#/quiosques';
  };

  const iconButton =
    'flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-elo shadow-[inset_0_0_0_2px_currentColor] transition-colors hover:bg-elo/10';

  return (
    <section id="marketplace" className="scroll-mt-20">
      <div className="lado pt-[clamp(36px,4.5vw,68px)]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <h1 className="titulo">Quiosques e serviços</h1>
            <p className="mt-3 text-lg">Onde comer, ficar e surfar em Saquarema.</p>
          </div>
          <button type="button" onClick={onOpenMerchantModal} className="botao botao--linha max-sm:hidden">
            Cadastrar meu negócio
          </button>
        </div>

        <nav aria-label="Tipos de lugar" className="no-scrollbar -mx-(--lado) mt-8 overflow-x-auto px-(--lado)">
          <ul className="flex w-max gap-1 pt-1 pr-2 pb-3 sm:gap-3">
            {[undefined, ...CATEGORIES].map((c) => {
              const on = c?.id === category?.id;
              return (
                <li key={c?.id ?? 'todos'}>
                  <a
                    href={c ? categoryHash(c) : '#/quiosques'}
                    aria-current={on ? 'true' : undefined}
                    className={`flex h-full min-h-15 items-center gap-2.5 rounded-2xl py-2 pr-5 font-display text-lg leading-tight font-bold whitespace-nowrap ${
                      c ? 'pl-3' : 'pl-5'
                    } ${on ? 'na-areia bg-papel' : 'hover:bg-papel/50'}`}
                  >
                    {c && <Umbrella color={c.color} turn={c.turn} className="w-11" />}
                    {c?.plural ?? 'Todos'}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-[1_1_300px]">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-suave" />
            <input
              type="text"
              placeholder="Buscar por prato, prancha ou nome do lugar"
              aria-label="Buscar lugares"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`campo min-h-14 pl-12 text-ellipsis ${searchQuery ? 'pr-22' : 'pr-4'}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="elo absolute top-1/2 right-1 min-h-11 -translate-y-1/2 cursor-pointer px-3 text-elo"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:w-full">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'padrao' | 'nota')}
            aria-label="Ordenar por"
            className="campo min-h-14 cursor-pointer font-semibold"
          >
            <option value="padrao">Ordem padrão</option>
            <option value="nota">Melhor avaliados</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            aria-pressed={onlyFavorites}
            className={`botao min-h-14 px-4 ${onlyFavorites ? 'botao--mar' : 'botao--linha'}`}
          >
            <Heart className={`h-5 w-5 ${onlyFavorites ? 'fill-current' : ''}`} />
            Favoritos
          </button>
          </div>
        </div>
      </div>

      <div className="mt-7 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        <div className="lado lg:pr-10">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-3">
            <p aria-live="polite" className="flex min-h-11 items-center">
              <span>
              <strong>
                {filteredMerchants.length} {filteredMerchants.length === 1 ? 'lugar' : 'lugares'}
              </strong>
              {filteredBeach && <> em {filteredBeach}</>}
              {!showList && <>, {mappedCount} no mapa</>}
              </span>
            </p>
            {!sideBySide && (
              <div className="flex" role="group" aria-label="Forma de exibir">
                {(['lista', 'mapa'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    aria-pressed={view === v}
                    className={`botao botao--menor first:rounded-r-none last:rounded-l-none ${view === v ? 'botao--mar' : 'botao--linha text-elo'}`}
                  >
                    {v === 'lista' ? 'Lista' : 'Mapa'}
                  </button>
                ))}
              </div>
            )}
            {hasActiveFilter && (
              <button type="button" onClick={resetFilters} className="elo min-h-11 cursor-pointer text-elo">
                Limpar filtros
              </button>
            )}
            {!showList ? (
              <p className="w-full text-suave">Toque em um guarda-sol para ver o lugar.</p>
            ) : (
              hasFeatured && (
                <p className="w-full text-sm text-suave">
                  Lugares com selo Destaque são parceiros do SAQUA ON e aparecem primeiro.
                </p>
              )
            )}
          </div>

          {!showList ? null : loading && merchants.length === 0 ? (
            <ul aria-label="Carregando os lugares" className="border-t border-linha">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex gap-5 border-b border-linha py-6">
                  <div className="h-36 w-32 animate-pulse bg-papel sm:w-56" />
                  <div className="h-7 flex-1 animate-pulse bg-papel" />
                </li>
              ))}
            </ul>
          ) : error && merchants.length === 0 ? (
            <p role="alert" className="border-t border-linha py-12 text-lg text-telha">
              {error}
            </p>
          ) : filteredMerchants.length === 0 ? (
            <div className="border-t border-linha py-12">
              <h2 className="titulo-menor">Nenhum lugar encontrado</h2>
              <p className="mt-3 text-lg">Tente outros termos ou limpe os filtros.</p>
              <button type="button" onClick={resetFilters} className="botao botao--mar mt-6">
                Limpar filtros
              </button>
            </div>
          ) : (
            <ul className="border-t border-linha">
              {filteredMerchants.map((merchant) => {
                const isFavorite = favorites.includes(merchant.id);
                return (
                  <li
                    key={merchant.id}
                    onMouseEnter={() => setActiveId(merchant.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onFocus={() => setActiveId(merchant.id)}
                    onBlur={() => setActiveId(null)}
                    className="grid grid-cols-[minmax(0,4fr)_minmax(0,5fr)] gap-x-4 border-b border-linha py-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-x-6"
                  >
                    <div className="na-areia relative aspect-square self-start bg-white p-1.5 sm:aspect-4/3">
                      <img
                        src={sized(merchant.image, 640) || FALLBACK_IMAGE}
                        decoding="async"
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={() => openDetail(merchant)}
                        aria-label={`Ver fotos, cardápio e promoções de ${merchant.name}`}
                        className="absolute inset-0 cursor-pointer"
                      />
                      <PlanBadge plan={merchant.plan} className="pointer-events-none absolute bottom-3 left-3 max-sm:bottom-2 max-sm:left-2" />
                    </div>

                    <div className="flex min-w-0 flex-col items-start">
                      <h2 className="text-[clamp(1.3125rem,2vw,1.75rem)]">
                        <button type="button" onClick={() => openDetail(merchant)} className="cursor-pointer text-left hover:underline hover:decoration-2 hover:underline-offset-4">
                          {merchant.name.replace(/ ?\S+$/, '')}{' '}
                          <span className="whitespace-nowrap">
                            {merchant.name.match(/\S+$/)?.[0]}
                            {merchant.verified && (
                              <ShieldCheck className="ml-1.5 inline h-5 w-5 align-[-2px] text-verde" aria-label="Verificado" />
                            )}
                          </span>
                        </button>
                      </h2>
                      <p className="mt-1.5 text-suave">
                        {merchant.category}, {merchant.beach}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-1.5">
                        {merchant.reviewCount > 0 ? (
                          <>
                            <Star className="h-5 w-5 fill-sol text-sol" aria-hidden="true" />
                            <strong>{formatDecimal(merchant.rating)}</strong>
                            <span className="text-suave">
                              em {merchant.reviewCount} {merchant.reviewCount === 1 ? 'avaliação' : 'avaliações'}
                            </span>
                          </>
                        ) : (
                          <span className="text-suave">Novo no SAQUA ON</span>
                        )}
                      </p>
                      {merchant.featuredDish && (
                        <p className="mt-2 leading-snug">
                          {merchant.featuredDish}
                          {merchant.featuredPrice && <strong className="block">{merchant.featuredPrice}</strong>}
                        </p>
                      )}
                      {merchant.promo && <p className="mt-2 leading-snug font-bold">{merchant.promo}</p>}
                    </div>

                    <div className="col-span-2 mt-4 flex items-center gap-3 sm:col-span-1 sm:col-start-2">
                      <button type="button" onClick={() => openDetail(merchant)} className="botao botao--mar botao--menor min-h-12 max-sm:flex-1">
                        Ver cardápio
                      </button>
                      <a
                        href={directionsUrl(merchant)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => trackEvent(merchant.id, 'rota')}
                        aria-label={`Como chegar em ${merchant.name}`}
                        title="Como chegar"
                        className={iconButton}
                      >
                        <Navigation className="h-5 w-5" />
                      </a>
                      <a
                        href={`https://wa.me/${merchant.whatsAppNumber}?text=${encodeURIComponent(
                          `Olá! Vi o perfil do ${merchant.name} no app SAQUA ON e gostaria de tirar uma dúvida!`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => trackEvent(merchant.id, 'whatsapp')}
                        aria-label={`Falar com ${merchant.name} no WhatsApp`}
                        title="WhatsApp"
                        className={iconButton}
                      >
                        <MessageCircle className="h-5 w-5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(merchant.id)}
                        aria-pressed={isFavorite}
                        aria-label={isFavorite ? `Tirar ${merchant.name} dos favoritos` : `Favoritar ${merchant.name}`}
                        title="Favoritar"
                        className={iconButton}
                      >
                        <Heart className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {showMap && (
          <div id="mapa" className="mapa h-[68dvh] scroll-mt-24 lg:sticky lg:top-(--topo) lg:h-[calc(100dvh-var(--topo))]">
            <KiosksMap kiosks={filteredMerchants} activeId={activeId} still={!sideBySide} />
          </div>
        )}
      </div>

      <div className="lado grid items-center gap-x-12 gap-y-6 py-[clamp(56px,7vw,104px)] md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Umbrella className="w-36 text-elo" />
        <div>
          <h2 className="titulo-menor">Tem um negócio em Saquarema?</h2>
          <p className="mt-3 max-w-[34em] text-lg">Cadastre grátis e seja encontrado por turistas e moradores todos os dias.</p>
        </div>
        <button type="button" onClick={onOpenMerchantModal} className="botao justify-self-start">
          Cadastrar meu negócio
        </button>
      </div>

      <MerchantDetailModal merchant={detail} onClose={closeDetail} onReview={onReview} onReport={onReport} />
    </section>
  );
};
