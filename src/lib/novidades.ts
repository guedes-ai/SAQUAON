import type { EventNews, EventNewsReport } from '../types';

export interface EventSuggestion extends EventNews {
  others: EventNews[];
}

export async function fetchEventNews(): Promise<EventNewsReport> {
  const res = await fetch('/api/noticias', { signal: AbortSignal.timeout(30_000) });
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(`/api/noticias respondeu ${res.status}`);
  return (await res.json()) as EventNewsReport;
}

const COMMON_WORDS = new Set(
  (
    'saquarema prefeitura municipal cidade regiao lagos praia praca teatro evento eventos edicao programacao atracao atracoes ' +
    'gratuito gratuita gratuitos gratuitas publico recebe recebera tera sera reune realiza promove apresenta apresentacao celebra ' +
    'confirma confirmada confirmado inicio abre comeca primeira primeiro cinco tres dias dia fim semana neste nesta este esta ' +
    'domingo segunda terca quarta quinta sexta sabado feira janeiro fevereiro marco abril maio junho julho agosto setembro outubro ' +
    'novembro dezembro com para por pela pelo dos das nos nas que uma sobre entre ate mais ano internacional nacional'
  ).split(' ')
);

const keywords = (title: string) =>
  new Set(
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((word) => word.length > 2 && !COMMON_WORDS.has(word))
  );

interface TitleAndDates {
  title: string;
  startDate: string | null;
  endDate: string | null;
}

export function isSameEvent(a: TitleAndDates, b: TitleAndDates): boolean {
  const wordsOfB = keywords(b.title);
  const shared = [...keywords(a.title)].filter((word) => wordsOfB.has(word)).length;
  if (!a.endDate || !b.endDate) return shared >= 2;
  return shared >= 1 && (a.startDate ?? '') <= b.endDate && (b.startDate ?? '') <= a.endDate;
}

export function groupNews(items: EventNews[]): EventSuggestion[] {
  const groups: EventNews[][] = [];
  for (const item of items) {
    const group = groups.find((g) => g.some((other) => isSameEvent(other, item)));
    if (group) group.push(item);
    else groups.push([item]);
  }
  const weight = (n: EventNews) => (n.startDate ? 2 : 0) + (n.source === 'Prefeitura' ? 1 : 0);
  return groups.map((group) => {
    const [main, ...others] = [...group].sort((a, b) => weight(b) - weight(a));
    return { ...main, others };
  });
}

export type Decisions = Record<string, 'publicado' | 'descartado'>;

const STORAGE_KEY = 'saquaon-noticias-vistas';

export function readDecisions(): Decisions {
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Decisions | null) ?? {};
  } catch {
    return {};
  }
}

export function saveDecisions(decisions: Decisions): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(Object.entries(decisions).slice(-500))));
  } catch {}
}

export const newsLinks = (s: EventSuggestion): string[] => [s.link, ...s.others.map((n) => n.link)];
