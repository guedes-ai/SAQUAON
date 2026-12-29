const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function parseISODate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export const dayISO = (when: string | Date): string => new Date(when).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

export const todayISO = (): string => dayISO(new Date());

export function formatDateRange(inicio: string, fim?: string | null, comAno = false): string {
  const a = parseISODate(inicio);
  const b = parseISODate(fim || inicio);
  const anoFim = comAno ? ` de ${b.y}` : '';
  const anoInicio = comAno && a.y !== b.y ? ` de ${a.y}` : '';
  if (!fim || fim === inicio) return `${a.d} de ${MESES[a.m - 1]}${anoFim}`;
  if (a.y === b.y && a.m === b.m) return `${a.d} a ${b.d} de ${MESES[a.m - 1]}${anoFim}`;
  return `${a.d} de ${MESES[a.m - 1]}${anoInicio} a ${b.d} de ${MESES[b.m - 1]}${anoFim}`;
}

export const listInWords = (items: string[]): string =>
  new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(items.map((i) => i.replace(/ & /g, ' e ')));

export function formatDateRangeShort(inicio: string, fim?: string | null): string {
  const a = parseISODate(inicio);
  const b = parseISODate(fim || inicio);
  const mes = (m: number) => MESES[m - 1].slice(0, 3);
  if (a.y === b.y && a.m === b.m) return a.d === b.d ? `${a.d} ${mes(a.m)}` : `${a.d} a ${b.d} ${mes(a.m)}`;
  return `${a.d} ${mes(a.m)} a ${b.d} ${mes(b.m)}`;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatPrice(value: number, aPartirDe = false): string {
  const text = brl.format(value).replace(/\u00a0/g, ' ');
  return aPartirDe ? `A partir de ${text}` : text;
}

export function formatPlanPrice(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
}

export const plainText = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
