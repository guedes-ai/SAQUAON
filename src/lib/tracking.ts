import { api, type StatEventType } from './api';

export function trackEvent(merchantId: string, tipo: StatEventType): void {
  if (tipo === 'visita') {
    const key = `saquaon:visita:${merchantId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {}
  }
  void api.registrarEvento(merchantId, tipo);
}
