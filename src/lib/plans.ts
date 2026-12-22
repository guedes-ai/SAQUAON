import type { KioskMerchant, PlanCode } from '../types';

export const PLAN_RANK: Record<PlanCode, number> = { gratuito: 0, pago: 1, premium: 2 };

export const isFeatured = (m: Pick<KioskMerchant, 'plan'>): boolean => m.plan !== 'gratuito';

export function sortByPlan<T extends KioskMerchant>(list: T[]): T[] {
  return [...list].sort(
    (a, b) =>
      PLAN_RANK[b.plan] - PLAN_RANK[a.plan] ||
      b.rating - a.rating ||
      b.reviewCount - a.reviewCount ||
      a.name.localeCompare(b.name, 'pt-BR')
  );
}
