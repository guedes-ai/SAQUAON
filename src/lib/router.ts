import { useSyncExternalStore } from 'react';

export type RouteId =
  | 'inicio'
  | 'mar'
  | 'quiosques'
  | 'eventos'
  | 'comunidade'
  | 'historia'
  | 'comerciantes';

export const ROUTE_PATHS: Record<RouteId, string> = {
  inicio: '#/',
  mar: '#/mar',
  quiosques: '#/quiosques',
  eventos: '#/eventos',
  comunidade: '#/comunidade',
  historia: '#/historia',
  comerciantes: '#/comerciantes',
};

const LEGACY_ANCHORS: Record<string, RouteId> = {
  radar: 'mar',
  'encontre-sua-praia': 'mar',
  marketplace: 'quiosques',
  eventos: 'eventos',
  comunidade: 'comunidade',
  igreja: 'historia',
  comerciantes: 'comerciantes',
};

const currentHash = () => (window.location.hash === '#mapa' ? '#/quiosques?ver=mapa' : window.location.hash);

export interface ParsedHash {
  route: RouteId;
  anchor: string | null;
  merchantSlug: string | null;
}

export function parseHash(hash: string = currentHash()): ParsedHash {
  const raw = hash.replace(/^#/, '');

  if (raw.startsWith('/')) {
    const [id, rest] = raw.slice(1).split('/');
    if (id === 'comercio' && rest) {
      let slug: string | null = null;
      try {
        slug = decodeURIComponent(rest.split('?')[0]) || null;
      } catch {
        slug = null;
      }
      return { route: 'quiosques', anchor: null, merchantSlug: slug };
    }
    const page = id.split('?')[0];
    return { route: Object.hasOwn(ROUTE_PATHS, page) ? (page as RouteId) : 'inicio', anchor: null, merchantSlug: null };
  }

  if (Object.hasOwn(LEGACY_ANCHORS, raw)) {
    return { route: LEGACY_ANCHORS[raw], anchor: raw, merchantSlug: null };
  }

  return { route: 'inicio', anchor: null, merchantSlug: null };
}

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

export function useRoute(): RouteId {
  return useSyncExternalStore(subscribe, () => parseHash().route, () => 'inicio' as RouteId);
}

export function useMerchantSlug(): string | null {
  return useSyncExternalStore(subscribe, () => parseHash().merchantSlug, () => null);
}

export function useRouteParam(name: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(currentHash().split('?')[1] ?? '').get(name),
    () => null
  );
}

export function goTo(route: RouteId) {
  window.location.hash = ROUTE_PATHS[route];
}
