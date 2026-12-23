import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Heart, LayoutGrid, Map as MapIcon, Search } from 'lucide-react';
import type { KioskMerchant } from '../types';
import { useData } from '../context/DataContext';
import { CATEGORIES } from '../lib/categories';
import { plainText } from '../lib/format';
import { merchantHash } from '../lib/links';
import { isFeatured, sortByPlan } from '../lib/plans';
import { useMerchantSlug, useRouteParam } from '../lib/router';
import { MerchantDetailModal } from './MerchantDetailModal';
import { PlaceCard } from './PlaceCard';
import { Umbrella } from './Umbrella';

const KiosksMap = lazy(() => import('./KiosksMap').then((m) => ({ default: m.KiosksMap })));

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

const pageQuery = (type: string | undefined, onMap: boolean): string => {
  const params = new URLSearchParams();
  if (type) params.set('tipo', type);
  if (onMap) params.set('ver', 'mapa');
  const query = params.toString();
  return query && `?${query}`;
};

const VIEWS = [
  { onMap: false, label: 'Lista', Icon: LayoutGrid },
  { onMap: true, label: 'Mapa', Icon: MapIcon },
];

const invite = {
  title: 'Tem um negócio em Saquarema?',
  text: 'Cadastre grátis e seja encontrado por turistas e moradores todos os dias.',
  button: 'Cadastrar meu negócio',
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
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(readFavorites);

  const typeSlug = useRouteParam('tipo');
  const category = CATEGORIES.find((c) => c.slug === typeSlug);
  const onMap = useRouteParam('ver') === 'mapa';
  const query = pageQuery(category?.slug, onMap);
  const placeHref = (m: KioskMerchant) => merchantHash(m) + query;
  const mapBox = useRef<HTMLDivElement>(null);

  const slug = useMerchantSlug();
  const detail = slug ? merchants.find((m) => (m.slug ?? m.id) === slug || m.id === slug) ?? null : null;
  const closeDetail = () => {
    window.location.hash = `#/quiosques${query}`;
  };

  useEffect(() => {
    if (!onMap) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mapBox.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, [onMap]);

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

  const search = plainText(searchQuery.trim());
  const filteredMerchants = (sortBy === 'padrao' ? sortByPlan(merchants) : merchants)
    .filter((merchant) => {
      if (filteredBeach && !merchant.beach.toLowerCase().includes(filteredBeach.toLowerCase())) return false;
      if (category && merchant.category !== category.id) return false;
      if (onlyFavorites && !favorites.includes(merchant.id)) return false;
      const { name, category: type, beach, specialty, featuredDish = '' } = merchant;
      return [name, type, beach, specialty, featuredDish].some((text) => plainText(text).includes(search));
    })
    .sort((x, y) => (sortBy === 'nota' ? y.rating - x.rating || y.reviewCount - x.reviewCount : 0));

  const waiting = loading && merchants.length === 0;
  const total = filteredMerchants.length;
  const mapped = filteredMerchants.filter((m) => typeof m.lat === 'number' && typeof m.lng === 'number').length;
  const hasFeatured = sortBy === 'padrao' && filteredMerchants.some(isFeatured);
  const hasActiveFilter = !!filteredBeach || !!category || searchQuery.trim() !== '' || onlyFavorites;
  const inviteFillsRow = !onMap && total % 2 === 1;
  const note = onMap
    ? 'Toque em um guarda-sol para ver o lugar.'
    : (waiting || hasFeatured) && 'Lugares com selo Destaque são parceiros do SAQUA ON e aparecem primeiro.';

  const resetFilters = () => {
    setSearchQuery('');
    setOnlyFavorites(false);
    onClearBeachFilter();
    window.location.hash = `#/quiosques${pageQuery(undefined, onMap)}`;
  };

  return (
    <section id="marketplace" className="scroll-mt-20">
      <div className="lado pt-[clamp(28px,3.4vw,52px)]">
        <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
          <h1 className="titulo">Quiosques e serviços</h1>
          <div className="relative min-w-0 flex-[1_1_300px] md:max-w-[34rem]">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-suave" />
            <input
              type="text"
              placeholder="Buscar prato, prancha ou lugar"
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
        </div>

        <div className="mt-4 flex flex-wrap items-start gap-x-6 pb-4 lg:mt-6 xl:items-center">
          <nav aria-label="Tipos de lugar" className="no-scrollbar -mx-(--lado) basis-[100vw] overflow-x-auto px-(--lado) xl:mx-0 xl:min-w-0 xl:basis-auto xl:px-0">
            <ul className="flex w-max gap-1 pt-1 pr-2 pb-3">
              {[undefined, ...CATEGORIES].map((c) => {
                const on = c?.id === category?.id;
                return (
                  <li key={c?.id ?? 'todos'}>
                    <a
                      href={`#/quiosques${pageQuery(c?.slug, onMap)}`}
                      aria-current={on ? 'true' : undefined}
                      className={`flex h-full min-h-14 items-center gap-2 rounded-2xl py-1.5 pr-4 font-display text-lg leading-tight font-bold whitespace-nowrap ${
                        c ? 'pl-2.5' : 'pl-4'
                      } ${on ? 'na-areia bg-papel' : 'hover:bg-papel/50'}`}
                    >
                      {c && <Umbrella color={c.color} turn={c.turn} className="w-10" />}
                      {c?.plural ?? 'Todos'}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav aria-label="Forma de ver os lugares" className="mb-2 flex max-sm:w-full xl:ml-auto">
            {VIEWS.map(({ onMap: map, label, Icon }) => (
              <a
                key={label}
                href={`#/quiosques${pageQuery(category?.slug, map)}`}
                aria-current={map === onMap ? 'page' : undefined}
                className={`botao min-h-13 px-5 text-base first:rounded-r-none last:rounded-l-none max-sm:flex-1 ${
                  map === onMap ? 'botao--mar' : 'botao--linha text-elo'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </a>
            ))}
          </nav>

          <div className="flex min-h-13 flex-wrap items-center gap-x-4 gap-y-1 max-sm:w-full sm:min-w-0 sm:flex-1 xl:basis-full">
            <p aria-live="polite" className={`${note ? 'max-xl:mr-auto' : 'mr-auto'} ${waiting ? 'invisible' : ''}`}>
              <strong>
                {total} {total === 1 ? 'lugar' : 'lugares'}
              </strong>
              {filteredBeach && <> em {filteredBeach}</>}
              {onMap && (mapped === total ? ' no mapa' : `, ${mapped} no mapa`)}
            </p>
            {note && <p className="text-sm text-suave max-xl:order-last max-xl:w-full xl:mr-auto">{note}</p>}
            {hasActiveFilter && (
              <button type="button" onClick={resetFilters} className="elo min-h-11 cursor-pointer text-elo">
                Limpar filtros
              </button>
            )}
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              aria-pressed={onlyFavorites}
              aria-label="Só os favoritos"
              className={`botao botao--menor px-3.5 ${onlyFavorites ? 'botao--mar' : 'botao--linha text-elo'}`}
            >
              <Heart className={`h-5 w-5 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span className="max-sm:hidden">Favoritos</span>
            </button>
            {!onMap && (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'padrao' | 'nota')}
                aria-label="Ordenar por"
                className="campo min-h-11.5 w-auto cursor-pointer py-1.5 font-semibold"
              >
                <option value="padrao">Ordem padrão</option>
                <option value="nota">Melhor avaliados</option>
              </select>
            )}
          </div>
        </div>

        {onMap ? null : waiting ? (
          <ul aria-label="Carregando os lugares" className="grid gap-x-12 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="@container border-t border-linha py-7">
                <div className="grid animate-pulse gap-x-6 gap-y-5 @min-[520px]:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]">
                  <div className="aspect-16/10 bg-papel @min-[520px]:aspect-auto @min-[520px]:min-h-78" />
                  <div className="h-56 @min-[520px]:h-auto">
                    <div className="h-7 w-3/4 bg-papel" />
                    <div className="mt-3 h-5 w-1/2 bg-papel" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : error && merchants.length === 0 ? (
          <p role="alert" className="border-t border-linha py-12 text-lg text-telha">
            {error}
          </p>
        ) : total === 0 ? (
          <div className="border-t border-linha py-12">
            <h2 className="titulo-menor">Nenhum lugar encontrado</h2>
            <p className="mt-3 text-lg">Tente outros termos ou limpe os filtros.</p>
            <button type="button" onClick={resetFilters} className="botao botao--mar mt-6">
              Limpar filtros
            </button>
          </div>
        ) : (
          <ul className={`grid gap-x-12 md:grid-cols-2 ${inviteFillsRow ? 'pb-[clamp(40px,5vw,80px)]' : ''}`}>
            {filteredMerchants.map((merchant) => (
              <li key={merchant.id} className="@container border-t border-linha py-7">
                <PlaceCard
                  merchant={merchant}
                  href={placeHref(merchant)}
                  isFavorite={favorites.includes(merchant.id)}
                  onToggleFavorite={() => toggleFavorite(merchant.id)}
                />
              </li>
            ))}
            {inviteFillsRow && (
              <li className="@container border-t border-linha py-7">
                <div className="grid h-full grid-cols-[minmax(0,2fr)_minmax(0,5fr)] content-center items-center gap-x-5 gap-y-5 @min-[520px]:grid-cols-[minmax(0,9fr)_minmax(0,11fr)] @min-[520px]:gap-x-6">
                  <Umbrella className="w-full max-w-48 justify-self-center text-elo @min-[520px]:row-span-2" />
                  <div>
                    <h2 className="text-[1.5625rem] @min-[520px]:text-[1.875rem]">{invite.title}</h2>
                    <p className="mt-2.5">{invite.text}</p>
                  </div>
                  <button type="button" onClick={onOpenMerchantModal} className="botao col-span-2 @min-[520px]:col-span-1 @min-[520px]:justify-self-start">
                    {invite.button}
                  </button>
                </div>
              </li>
            )}
          </ul>
        )}
      </div>

      {onMap && (
        <div ref={mapBox} className="mapa h-[62dvh] min-h-104 scroll-mt-(--topo) scroll-mb-20 lg:h-[calc(100dvh-16rem)] min-[1080px]:scroll-mb-0">
          <Suspense fallback={null}>
            <KiosksMap kiosks={filteredMerchants} hrefOf={placeHref} />
          </Suspense>
        </div>
      )}

      {!inviteFillsRow && (
        <div className="lado grid items-center gap-x-12 gap-y-6 py-[clamp(56px,7vw,104px)] md:grid-cols-[auto_minmax(0,1fr)_auto]">
          <Umbrella className="w-36 text-elo" />
          <div>
            <h2 className="titulo-menor">{invite.title}</h2>
            <p className="mt-3 max-w-[34em] text-lg">{invite.text}</p>
          </div>
          <button type="button" onClick={onOpenMerchantModal} className="botao justify-self-start">
            {invite.button}
          </button>
        </div>
      )}

      <MerchantDetailModal merchant={detail} onClose={closeDetail} onReview={onReview} onReport={onReport} />
    </section>
  );
};
