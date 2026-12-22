import type { KioskMerchant } from '../types';

export function directionsUrl(m: KioskMerchant): string {
  if (typeof m.lat === 'number' && typeof m.lng === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
  }
  const query = [m.name, m.distanceOrAddress, 'Saquarema, RJ'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function merchantHash(m: KioskMerchant): string {
  return `#/comercio/${encodeURIComponent(m.slug ?? m.id)}`;
}

export function merchantShareUrl(m: KioskMerchant): string {
  return `${window.location.origin}${window.location.pathname}${merchantHash(m)}`;
}
