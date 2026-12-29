import type { EventNews, EventNewsReport } from '../types';
import type { CityEvent } from './api';
import { dayISO } from './format';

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

const GENERIC_WORDS = new Set(
  (
    'festival festa show shows musical cultural esportiva esportivo corrida campeonato torneio copa circuito etapa encontro exposicao ' +
    'mostra baile desfile oficina surf surfe verao natal especial oficial nova novo grande'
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

function sharedWords(a: string, b: string): string[] {
  const wordsOfB = keywords(b);
  return [...keywords(a)].filter((word) => wordsOfB.has(word));
}

export function isSameEvent(a: TitleAndDates, b: TitleAndDates): boolean {
  const shared = sharedWords(a.title, b.title);
  if (!a.endDate || !b.endDate) return shared.length >= 2;
  if (shared.length === 0 || (a.startDate ?? '') > b.endDate || (b.startDate ?? '') > a.endDate) return false;
  return shared.length >= 2 || !GENERIC_WORDS.has(shared[0]) || Math.min(keywords(a.title).size, keywords(b.title).size) === 1;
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
    const [main, ...others] = [...group].sort((a, b) => weight(b) - weight(a) || b.publishedAt.localeCompare(a.publishedAt));
    return { ...main, others };
  });
}

export interface DateChange {
  key: string;
  event: CityEvent;
  news: EventNews;
  startDate: string;
  endDate: string;
  linkUrl: string;
}

const countDays = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / 864e5 + 1;
const siteOf = (link: string) => link.split('/')[2];

export function findDateChanges(events: CityEvent[], items: EventNews[], today: string): DateChange[] {
  const groups = groupNews(items).map(newsLinks);
  const sites = new Set(items.map((n) => siteOf(n.link)));

  return events.flatMap((event) => {
    const [start, end] = [event.dataInicio, event.dataFim || event.dataInicio];
    if (end < today) return [];
    const group = groups.find((links) => links.includes(event.linkUrl)) ?? [];
    const source = items.find((n) => n.link === event.linkUrl);
    const followsSource = source !== undefined && (source.startDate ?? start) === start && source.endDate === end;
    const isNewer = (n: EventNews) => (followsSource ? n.publishedAt > source.publishedAt : n.publishedAt >= dayISO(event.atualizadoEm));
    const isAbout = (n: EventNews) =>
      group.includes(n.link) ||
      isSameEvent({ title: event.titulo, startDate: start, endDate: end }, n) ||
      sharedWords(event.titulo, n.title).length >= 2;

    const dated = items
      .filter((n) => n.endDate && n !== source && isNewer(n) && isAbout(n))
      .map((news) => ({ news, startDate: news.startDate ?? start, endDate: news.endDate ?? end }))
      .filter((d) => {
        const insideTheEvent = d.startDate >= start && d.endDate <= end;
        const onlySomeDays = countDays(d.startDate, d.endDate) <= countDays(start, end) / 2;
        return d.startDate <= d.endDate && !(insideTheEvent && onlySomeDays);
      })
      .map((d) => {
        const alreadyStarted = d.news.publishedAt > start && d.startDate > start && d.startDate <= end;
        return alreadyStarted ? { ...d, startDate: start } : d;
      })
      .sort((a, b) => b.news.publishedAt.localeCompare(a.news.publishedAt) || Number(b.news.source === 'Prefeitura') - Number(a.news.source === 'Prefeitura'));

    const latest = dated[0];
    if (!latest || (latest.startDate === start && latest.endDate === end)) return [];
    const sameDates = dated.filter((d) => d.startDate === latest.startDate && d.endDate === latest.endDate);
    const best = sameDates.find((d) => d.news.source === 'Prefeitura') ?? latest;
    return [
      {
        ...best,
        key: [event.id, best.startDate, best.endDate].join('|'),
        event,
        linkUrl: !event.linkUrl || sites.has(siteOf(event.linkUrl)) ? best.news.link : event.linkUrl,
      },
    ];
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
